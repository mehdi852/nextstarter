/**
 * Password-reset template. Sent when a user requests a reset link; the link is
 * single-use and short-lived.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Callout,
  EmailButton,
  Eyebrow,
  LinkFallback,
  Paragraph,
  Title,
} from "./_components/ui";

export interface PasswordResetEmailProps {
  /** Absolute, single-use reset link. */
  resetUrl: string;
  /** Optional display name for a warmer greeting. */
  userName?: string | null;
  /** Human-friendly link lifetime, e.g. "1 hour". */
  expiresIn?: string;
}

export function PasswordResetEmail({
  resetUrl,
  userName,
  expiresIn = "1 hour",
}: PasswordResetEmailProps) {
  return (
    <EmailLayout preview={`Reset your ${emailSite.name} password`}>
      <Eyebrow>Account security</Eyebrow>
      <Title>Reset your password</Title>
      <Paragraph>{userName ? `Hi ${userName},` : "Hi there,"}</Paragraph>
      <Paragraph>
        We received a request to reset the password for your {emailSite.name}{" "}
        account. Click the button below to choose a new one.
      </Paragraph>
      <EmailButton href={resetUrl}>Reset password</EmailButton>
      <LinkFallback url={resetUrl} />
      <Callout tone="warning" title={`This link expires in ${expiresIn}.`}>
        If you didn&apos;t request a password reset, you can safely ignore this
        email — your password won&apos;t change until you create a new one.
      </Callout>
    </EmailLayout>
  );
}

PasswordResetEmail.PreviewProps = {
  resetUrl: "https://nextstarter.example/reset-password?token=preview-reset-token",
  userName: "Alex",
  expiresIn: "1 hour",
} satisfies PasswordResetEmailProps;

export default PasswordResetEmail;
