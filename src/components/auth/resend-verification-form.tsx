"use client";

import { useActionState } from "react";

import { resendVerificationAction } from "@/app/(auth)/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export function ResendVerificationForm({
  defaultEmail,
}: {
  defaultEmail?: string;
}) {
  const [state, action] = useActionState(resendVerificationAction, undefined);

  if (state?.ok && state.message) {
    return <FormMessage message={state.message} tone="success" />;
  }

  return (
    <form action={action} className="space-y-4">
      {state?.message ? <FormMessage message={state.message} /> : null}

      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        defaultValue={defaultEmail}
        errors={state?.errors?.email}
      />

      <SubmitButton pendingLabel="Sending…">Resend verification link</SubmitButton>
    </form>
  );
}
