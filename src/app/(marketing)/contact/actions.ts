"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { rateLimit, ipFromHeaders } from "@/lib/rate-limit";
import {
  sendContactAutoReplyEmail,
  sendContactNotificationEmail,
} from "@/lib/mail";
import {
  contactSubmissionSchema,
  type ContactActionResult,
  type ContactFormInput,
  type ContactSubmissionInput,
} from "@/lib/validations/contact";

/**
 * Public Contact form Server Action (Phase 13).
 *
 * Not gated (anyone can reach the page), so it is treated as an untrusted entry
 * point and layers its own defenses:
 *   1. re-validates the input with zod (never trusts the client);
 *   2. a HONEYPOT decoy — a filled `company` field means a bot, and we silently
 *      "succeed" without persisting so the bot gets no signal;
 *   3. a per-IP / per-session RATE LIMIT (reusable `rateLimit`, Phase 16 seam);
 *   4. persists a `ContactMessage`, then emails the team + an auto-reply to the
 *      sender via `src/lib/mail.ts` (the send calls Phase 14 will template).
 *
 * Email delivery is best-effort: `sendEmail` never throws (it console-logs when
 * `RESEND_API_KEY` is blank), and a delivery failure must not lose the message —
 * the persisted row is the source of truth.
 */

/** Contact submissions: 3 per 10 minutes per IP/session (token bucket). */
const CONTACT_RATE_LIMIT = { limit: 3, windowMs: 10 * 60 * 1000 } as const;

const VISIBLE_FIELDS: readonly (keyof ContactFormInput)[] = [
  "name",
  "email",
  "subject",
  "message",
];

function fieldErrorsFrom(
  error: z.ZodError,
): Partial<Record<keyof ContactFormInput, string[]>> {
  const flat = z.flattenError(error);
  const out: Partial<Record<keyof ContactFormInput, string[]>> = {};
  for (const [key, value] of Object.entries(flat.fieldErrors)) {
    if (
      VISIBLE_FIELDS.includes(key as keyof ContactFormInput) &&
      Array.isArray(value) &&
      value.length > 0
    ) {
      out[key as keyof ContactFormInput] = value as string[];
    }
  }
  return out;
}

export async function submitContactAction(
  input: ContactSubmissionInput,
): Promise<ContactActionResult> {
  // 1. Validate shape (defense in depth — the client also validates).
  const parsed = contactSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const data = parsed.data;

  // 2. Honeypot: a real user never fills `company`. Pretend success, drop it.
  if (data.company && data.company.trim().length > 0) {
    return { ok: true, message: "Thanks — your message has been sent." };
  }

  // Request context (read once) — used for the rate-limit key + the stored row.
  const headersList = await headers();
  const ip = ipFromHeaders(headersList);
  const userAgent = headersList.get("user-agent");
  const user = await getCurrentUser();

  // 3. Rate limit per signed-in user, else per IP.
  const limit = await rateLimit({
    name: "contact",
    identifier: user?.id ?? ip,
    ...CONTACT_RATE_LIMIT,
  });
  if (!limit.ok) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterMs / 60000));
    return {
      ok: false,
      throttled: true,
      message: `You've sent a few messages already. Please wait about ${minutes} minute${
        minutes === 1 ? "" : "s"
      } and try again.`,
    };
  }

  // 4. Persist the message (source of truth), then notify.
  await db.contactMessage.create({
    data: {
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      userId: user?.id ?? null,
      ip,
      userAgent,
    },
  });

  // Fire-and-forget notifications; never fail the submission on email trouble.
  const payload = {
    name: data.name,
    email: data.email,
    subject: data.subject,
    message: data.message,
  };
  try {
    await Promise.allSettled([
      sendContactNotificationEmail(payload),
      sendContactAutoReplyEmail(payload),
    ]);
  } catch (error) {
    console.error("[contact] notification email error:", error);
  }

  return {
    ok: true,
    message: "Thanks — your message has been sent. We'll be in touch soon.",
  };
}
