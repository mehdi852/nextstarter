import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeader } from "@/components/auth/auth-header";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your NextStarter password.",
};

export default function ForgotPasswordPage() {
  return (
    <div>
      <AuthHeader
        title="Forgot your password?"
        subtitle="Enter your email and we'll send you a link to reset it."
      />

      <ForgotPasswordForm />

      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Remembered it?{" "}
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
