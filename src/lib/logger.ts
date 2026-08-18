/**
 * Minimal structured logger (Phase 16).
 *
 * Isomorphic on purpose: it is used by server code (the Stripe webhook, the
 * health route, Server Actions) AND by Client error boundaries. It wraps
 * `console` — never touches secrets — so it is safe on both sides.
 *
 * - On the server it emits one JSON object per line (`{ level, msg, time, … }`),
 *   which log aggregators (Datadog, Logtail, Vercel drains, …) parse for free.
 * - In the browser / dev it logs a readable object via the matching console
 *   method so the DevTools console stays legible.
 *
 * Swap the `emit` sink for a real transport (pino, OpenTelemetry, …) without
 * touching call sites.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogFields = Record<string, unknown>;

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const isServer = typeof window === "undefined";
const isProd = process.env.NODE_ENV === "production";

// Quieter by default in production; everything in dev. Override with LOG_LEVEL.
const MIN_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel | undefined) ?? (isProd ? "info" : "debug");

/** Serialize an unknown thrown value into safe, structured fields. */
export function serializeError(error: unknown): LogFields {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(("digest" in error && error.digest
        ? { digest: (error as { digest?: string }).digest }
        : {}) as LogFields),
    };
  }
  return { error: String(error) };
}

function emit(level: LogLevel, message: string, fields?: LogFields): void {
  if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[MIN_LEVEL]) return;

  const record = {
    level,
    msg: message,
    time: new Date().toISOString(),
    ...fields,
  };

  const consoleMethod =
    level === "error"
      ? console.error
      : level === "warn"
        ? console.warn
        : console.log;

  if (isServer && isProd) {
    // Structured single-line JSON for log drains.
    consoleMethod(JSON.stringify(record));
  } else {
    consoleMethod(`[${level}] ${message}`, fields ?? {});
  }
}

export interface Logger {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
  /** Derive a logger that stamps `bindings` onto every record (e.g. a request id). */
  child(bindings: LogFields): Logger;
}

function createLogger(bindings: LogFields = {}): Logger {
  return {
    debug: (message, fields) => emit("debug", message, { ...bindings, ...fields }),
    info: (message, fields) => emit("info", message, { ...bindings, ...fields }),
    warn: (message, fields) => emit("warn", message, { ...bindings, ...fields }),
    error: (message, fields) => emit("error", message, { ...bindings, ...fields }),
    child: (childBindings) => createLogger({ ...bindings, ...childBindings }),
  };
}

export const logger = createLogger();
