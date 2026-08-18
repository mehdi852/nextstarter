/**
 * Barrel for the transactional email templates. `src/lib/mail.ts` imports the
 * components from here and renders them with `@react-email/render`; the
 * react-email preview (`email dev --dir src/emails`) imports each `*.tsx`
 * template file directly. This file is `.ts` with named exports only, so the
 * preview scanner does not treat it as a renderable email.
 */
export { VerifyEmail, type VerifyEmailProps } from "./verify-email";
export {
  PasswordResetEmail,
  type PasswordResetEmailProps,
} from "./password-reset";
export {
  OrganizationInvitationEmail,
  type OrganizationInvitationEmailProps,
} from "./organization-invitation";
export {
  SubscriptionReceiptEmail,
  type SubscriptionReceiptEmailProps,
} from "./subscription-receipt";
export {
  PaymentFailedEmail,
  type PaymentFailedEmailProps,
} from "./payment-failed";
export {
  ContactAutoReplyEmail,
  type ContactAutoReplyEmailProps,
} from "./contact-auto-reply";
export {
  ContactNotificationEmail,
  type ContactNotificationEmailProps,
} from "./contact-notification";
export { ContactReplyEmail, type ContactReplyEmailProps } from "./contact-reply";
export { NotificationEmail, type NotificationEmailProps } from "./notification";
