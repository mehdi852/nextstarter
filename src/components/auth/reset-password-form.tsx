"use client";

import { useActionState } from "react";

import { resetPasswordAction } from "@/app/(auth)/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, undefined);

  return (
    <form action={action} className="space-y-4">
      {state?.message ? <FormMessage message={state.message} /> : null}

      {/* The token travels with the form so the Server Action can consume it. */}
      <input type="hidden" name="token" value={token} />

      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        errors={state?.errors?.password}
      />

      <SubmitButton pendingLabel="Updating…">Update password</SubmitButton>
    </form>
  );
}
