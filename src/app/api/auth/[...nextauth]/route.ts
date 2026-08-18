// Auth.js v5 REST endpoints (sign-in/out, OAuth callbacks, session, csrf, ...).
// The actual configuration lives in src/auth.ts; we only re-export the handlers.
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
