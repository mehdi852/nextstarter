import type Stripe from "stripe";

import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { handleStripeEvent } from "@/lib/stripe-webhook";
import { logger, serializeError } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { Prisma } from "@/generated/prisma/client";

const log = logger.child({ scope: "stripe-webhook" });

/**
 * Stripe webhook endpoint (Phase 10).
 *
 * MUST be reachable unauthenticated — Stripe posts here directly (the proxy
 * already excludes `/api/*`). Security comes from the signature check, not a
 * session. This route:
 *  1. reads the RAW request body (`request.text()`) — required for signature
 *     verification; any parsing/transform would break the HMAC,
 *  2. verifies `stripe-signature` against `STRIPE_WEBHOOK_SECRET`,
 *  3. dedupes via the `WebhookEvent` table (process-once by Stripe event id),
 *  4. reconciles subscription state, then ACKs.
 *
 * Failure semantics: a bad/missing signature or unconfigured billing → 400
 * (never 500). A downstream processing error → 500 so Stripe retries.
 */

// Never statically prerender or cache; always execute per request on Node
// (the Stripe SDK + raw-body crypto require the Node.js runtime, not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function bad(message: string): Response {
  return new Response(message, { status: 400 });
}

export async function POST(request: Request): Promise<Response> {
  // Cheap flood protection before any crypto/DB work. Stripe spreads deliveries
  // out and retries on 429, so a generous per-IP cap cannot drop real events but
  // does blunt an abusive flood against this unauthenticated endpoint.
  const limit = await rateLimit({
    name: "stripe-webhook",
    limit: 100,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return new Response("Too many requests.", {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) },
    });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return bad("Missing Stripe signature.");

  // Raw body — do NOT use request.json(); the signature is over the exact bytes.
  const payload = await request.text();

  if (!isStripeConfigured() || !env.STRIPE_WEBHOOK_SECRET) {
    // Can't verify without keys/secret. Log the blocker and reject as a bad
    // request (a 400, never a 500) so an unsigned probe is cleanly refused.
    log.error(
      "Received an event but Stripe is not configured (STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET are empty).",
    );
    return bad("Billing is not configured.");
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid payload";
    log.warn("Signature verification failed", { reason: message });
    return bad(`Webhook signature verification failed: ${message}`);
  }

  // --- Idempotency (process-once) -------------------------------------------
  const existing = await db.webhookEvent.findUnique({
    where: { eventId: event.id },
    select: { processedAt: true },
  });
  if (existing?.processedAt) {
    // Already handled — ack so Stripe stops retrying.
    return Response.json({ received: true, duplicate: true });
  }

  // Record receipt (create-if-absent). A unique-violation race means another
  // delivery is already handling it, so we ack and let that one win.
  if (!existing) {
    try {
      await db.webhookEvent.create({
        data: {
          eventId: event.id,
          type: event.type,
          payload: event.data.object as unknown as Prisma.InputJsonValue,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return Response.json({ received: true, duplicate: true });
      }
      throw error;
    }
  }

  // --- Process ---------------------------------------------------------------
  try {
    await handleStripeEvent(event);
    await db.webhookEvent.update({
      where: { eventId: event.id },
      data: { processedAt: new Date(), error: null },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.error("Failed to process event", {
      eventType: event.type,
      eventId: event.id,
      ...serializeError(error),
    });
    await db.webhookEvent.update({
      where: { eventId: event.id },
      data: { error: message.slice(0, 500) },
    });
    // 500 so Stripe retries with backoff.
    return new Response("Webhook handler failed.", { status: 500 });
  }

  return Response.json({ received: true });
}
