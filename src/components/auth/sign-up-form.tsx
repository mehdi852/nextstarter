"use client";

import { useActionState } from "react";

import { signUpAction } from "@/app/(auth)/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export function SignUpForm({
  callbackUrl,
  defaultEmail,
}: {
  callbackUrl?: string;
  defaultEmail?: string;
}) {
  const [state, action] = useActionState(signUpAction, undefined);

  return (
    <form action={action} className="space-y-4">
      {callbackUrl ? (
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
      ) : null}
      {state?.message ? (
        <FormMessage message={state.message} tone={state.ok ? "success" : "error"} />
      ) : null}

      <Field
        label="Name"
        name="name"
        autoComplete="name"
        placeholder="Ada Lovelace"
        errors={state?.errors?.name}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        defaultValue={defaultEmail}
        errors={state?.errors?.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        errors={state?.errors?.password}
      />

      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>

      <p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
        Use at least 8 characters with a mix of letters and numbers.
      </p>
    </form>
  );
}
