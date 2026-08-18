"use client";

import { signOutAction } from "@/app/(auth)/actions";
import { SubmitButton } from "@/components/auth/ui";

/** Sign-out control backed by the `signOutAction` Server Action. */
export function SignOutButton() {
  return (
    <form action={signOutAction} className="w-full sm:w-auto">
      <SubmitButton variant="secondary" pendingLabel="Signing out…">
        Sign out
      </SubmitButton>
    </form>
  );
}
