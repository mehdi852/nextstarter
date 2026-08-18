import type { Metadata } from "next";
import Link from "next/link";

/** Auth surfaces shouldn't be indexed — they're transient, gated entry points. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Shared minimal layout for every page in the (auth) route group:
 * sign-in, sign-up, forgot/reset password, and email verification.
 *
 * Purely presentational — auth redirects (e.g. bouncing an already-signed-in
 * user away from /sign-in) are handled per page so pages that a logged-in user
 * may legitimately visit (verify-email, reset-password) still work.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            NextStarter
          </Link>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-950">
          {children}
        </div>
      </div>
    </main>
  );
}
