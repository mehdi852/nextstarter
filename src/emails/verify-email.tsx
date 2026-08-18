/**
 * Welcome + verify-email template. Sent on sign-up (and on email change /
 * resend) so a new account can confirm ownership of its address.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Divider,
  EmailButton,
  Eyebrow,
  LinkFallback,
  Paragraph,
  Title,
} from "./_components/ui";

export interface VerifyEmailProps {
  /** Absolute, single-use verification link. */
  verifyUrl: string;
  /** Optional first name / display name for a warmer greeting. */
  userName?: string | null;
}

export function VerifyEmail({ verifyUrl, userName }: VerifyEmailProps) {
  return (
    <EmailLayout
      preview={`Confirm your email to finish setting up your ${emailSite.name} account`}
    >
      <Eyebrow>Welcome to {emailSite.name}</Eyebrow>
      <Title>Confirm your email address</Title>
      <Paragraph>{userName ? `Hi ${userName},` : "Welcome aboard!"}</Paragraph>
      <Paragraph>
        Thanks for signing up for {emailSite.name}. Please confirm this is your
        email address to activate your account and secure it.
      </Paragraph>
      <EmailButton href={verifyUrl}>Verify email address</EmailButton>
      <LinkFallback url={verifyUrl} />
      <Divider />
      <Paragraph muted small style={{ margin: 0 }}>
        If you didn&apos;t create a {emailSite.name} account, you can safely
        ignore this email — no account will be activated.
      </Paragraph>
    </EmailLayout>
  );
}

VerifyEmail.PreviewProps = {
  verifyUrl:
    "https://nextstarter.example/verify-email?token=preview-verification-token",
  userName: "Alex",
} satisfies VerifyEmailProps;

export default VerifyEmail;
