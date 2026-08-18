import type { Metadata } from "next";
import Link from "next/link";

import { db } from "@/lib/db";
import { consumeVerificationToken } from "@/lib/tokens";
import { AuthHeader } from "@/components/auth/auth-header";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { FormMessage } from "@/components/auth/ui";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Verify your NextStarter email address.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : undefined;

  // --- Token click: verify the address --------------------------------------
  if (token) {
    const result = await consumeVerificationToken(token);

    if (result.ok) {
      // Idempotent: only flips rows that still need verification.
      await db.user.updateMany({
        where: { email: result.email, emailVerified: null },
        data: { emailVerified: new Date() },
      });

      return (
        <div>
          <AuthHeader title="Email verified" />
          <FormMessage
            tone="success"
            message="Your email address has been verified. You're all set."
          />
          <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            <Link
              href="/dashboard"
              className="font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
            >
              Continue to dashboard
            </Link>
          </p>
        </div>
      );
    }

    return (
      <div>
        <AuthHeader
          title="Verification failed"
          subtitle="This verification link is invalid or has expired. Request a new one below."
        />
        <ResendVerificationForm />
        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          <Link
            href="/sign-in"
            className="font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  // --- No token: "check your inbox" + resend --------------------------------
  const email = typeof sp.email === "string" ? sp.email : undefined;
  return (
    <div>
      <AuthHeader
        title="Check your email"
        subtitle={
          email
            ? `We sent a verification link to ${email}. Click it to confirm your address.`
            : "We've sent you a verification link. Click it to confirm your email address."
        }
      />
      <ResendVerificationForm defaultEmail={email} />
      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        <Link
          href="/dashboard"
          className="font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
        >
          Skip for now
        </Link>
      </p>
    </div>
  );
}
