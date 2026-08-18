"use client";

import { useActionState } from "react";

import { requestPasswordResetAction } from "@/app/(auth)/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordResetAction, undefined);

  // On success we show the confirmation notice instead of the form.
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
        errors={state?.errors?.email}
      />

      <SubmitButton pendingLabel="Sending…">Send reset link</SubmitButton>
    </form>
  );
}
