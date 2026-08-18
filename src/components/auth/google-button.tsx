import { googleSignInAction } from "@/app/(auth)/actions";
import { GoogleIcon, SubmitButton } from "@/components/auth/ui";

/**
 * "Continue with Google" button. Submits to the `googleSignInAction` Server
 * Action, which kicks off the OAuth redirect. Only render this when Google is
 * configured (see `isGoogleAuthEnabled`).
 */
export function GoogleButton({ label = "Continue with Google" }: { label?: string }) {
  return (
    <form action={googleSignInAction}>
      <SubmitButton variant="secondary" pendingLabel="Redirecting…">
        <GoogleIcon />
        {label}
      </SubmitButton>
    </form>
  );
}
