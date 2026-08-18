import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeader } from "@/components/auth/auth-header";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { FormMessage } from "@/components/auth/ui";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your NextStarter account.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div>
        <AuthHeader title="Reset your password" />
        <FormMessage message="This reset link is missing or invalid. Please request a new one." />
        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          <Link
            href="/forgot-password"
            className="font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
          >
            Request a new link
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <AuthHeader
        title="Choose a new password"
        subtitle="Enter a new password for your account."
      />

      <ResetPasswordForm token={token} />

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
