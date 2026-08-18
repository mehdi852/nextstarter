import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { isGoogleAuthEnabled } from "@/auth";
import { getCurrentUser } from "@/lib/dal";
import { sanitizeCallbackUrl } from "@/lib/validations/auth";
import { AuthHeader, OrDivider } from "@/components/auth/auth-header";
import { GoogleButton } from "@/components/auth/google-button";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your NextStarter account.",
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; email?: string }>;
}) {
  const sp = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(sp.callbackUrl);

  // DB-backed check (not the raw token) so an invalidated/deleted session
  // doesn't bounce and loop.
  const currentUser = await getCurrentUser();
  if (currentUser) redirect(callbackUrl);

  return (
    <div>
      <AuthHeader
        title="Create your account"
        subtitle="Start building with NextStarter in seconds."
      />

      {isGoogleAuthEnabled ? (
        <>
          <GoogleButton label="Sign up with Google" />
          <OrDivider label="or sign up with email" />
        </>
      ) : null}

      <SignUpForm
        callbackUrl={sp.callbackUrl ? callbackUrl : undefined}
        defaultEmail={sp.email}
      />

      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Already have an account?{" "}
        <Link
          href={
            sp.callbackUrl
              ? `/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`
              : "/sign-in"
          }
          className="font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
        >
          Sign in
        </Link>
      </p>

      <p className="mt-4 text-center text-xs leading-5 text-zinc-400 dark:text-zinc-500">
        By creating an account you agree to our Terms of Service and Privacy
        Policy.
      </p>
    </div>
  );
}
