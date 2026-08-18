import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { isGoogleAuthEnabled } from "@/auth";
import { getCurrentUser } from "@/lib/dal";
import { sanitizeCallbackUrl } from "@/lib/validations/auth";
import { AuthHeader, OrDivider } from "@/components/auth/auth-header";
import { GoogleButton } from "@/components/auth/google-button";
import { SignInForm } from "@/components/auth/sign-in-form";
import { FormMessage } from "@/components/auth/ui";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your NextStarter account.",
};

// Friendly copy for the error codes Auth.js may redirect here with (?error=).
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "This email is already registered with a different sign-in method. Try signing in the way you did originally.",
  AccessDenied: "Access denied. Your account may be suspended or blocked.",
  Configuration: "Sign-in is temporarily unavailable. Please try again later.",
  CredentialsSignin: "Invalid email or password.",
  Verification: "That link is invalid or has expired.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string; callbackUrl?: string }>;
}) {
  const sp = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(sp.callbackUrl);

  // Use the DB-backed DAL (not the raw token) so a stale/invalidated/deleted
  // session doesn't bounce back and create a redirect loop.
  const currentUser = await getCurrentUser();
  if (currentUser) redirect(callbackUrl);

  const errorMessage = sp.error
    ? (AUTH_ERROR_MESSAGES[sp.error] ??
      "Something went wrong during sign-in. Please try again.")
    : null;

  return (
    <div>
      <AuthHeader
        title="Welcome back"
        subtitle="Sign in to continue to your dashboard."
      />

      {sp.reset ? (
        <div className="mb-4">
          <FormMessage
            tone="success"
            message="Your password has been updated. Sign in with your new password."
          />
        </div>
      ) : null}

      {errorMessage ? (
        <div className="mb-4">
          <FormMessage message={errorMessage} />
        </div>
      ) : null}

      {isGoogleAuthEnabled ? (
        <>
          <GoogleButton />
          <OrDivider label="or continue with email" />
        </>
      ) : null}

      <SignInForm callbackUrl={sp.callbackUrl ? callbackUrl : undefined} />

      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Don&apos;t have an account?{" "}
        <Link
          href={
            sp.callbackUrl
              ? `/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`
              : "/sign-up"
          }
          className="font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
