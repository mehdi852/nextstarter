import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { serializeError } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";

/**
 * Liveness / readiness probe. Returns 200 with minimal JSON when the process is
 * up and the database is reachable, or 503 when the DB check fails — suitable
 * for uptime monitors, load-balancer health checks, and container orchestration.
 *
 * Never cached; always reflects the live state.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET() {
  // Cheap flood protection for an unauthenticated public endpoint.
  const limit = await rateLimit({
    name: "health",
    limit: 60,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { status: "throttled" },
      {
        status: 429,
        headers: {
          ...NO_STORE,
          "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)),
        },
      },
    );
  }

  const startedAt = Date.now();
  try {
    // Lightweight round-trip that proves the pool + DB are alive.
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        db: "up",
        uptime: Math.round(process.uptime()),
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE },
    );
  } catch (error) {
    logger.error("Health check failed: database unreachable", {
      ...serializeError(error),
      latencyMs: Date.now() - startedAt,
    });
    return NextResponse.json(
      { status: "error", db: "down", timestamp: new Date().toISOString() },
      { status: 503, headers: NO_STORE },
    );
  }
}
