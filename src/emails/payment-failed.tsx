/**
 * Payment-failed (dunning) template. Sent on Stripe `invoice.payment_failed` so
 * the customer can update their payment method before the subscription lapses.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Callout,
  DetailRow,
  DetailTable,
  EmailButton,
  Eyebrow,
  LinkFallback,
  Paragraph,
  Title,
} from "./_components/ui";

export interface PaymentFailedEmailProps {
  /** Plan display name, e.g. "Pro". */
  planName?: string | null;
  /** Pre-formatted amount due, e.g. "$19.00". */
  amount?: string | null;
  /** Recipient display name. */
  customerName?: string | null;
  /** Where the customer can pay / update their card (hosted invoice or portal). */
  updatePaymentUrl: string;
  /** Pre-formatted date of the next automatic retry, if any. */
  nextAttempt?: string | null;
}

export function PaymentFailedEmail({
  planName,
  amount,
  customerName,
  updatePaymentUrl,
  nextAttempt,
}: PaymentFailedEmailProps) {
  return (
    <EmailLayout
      preview={`Action required: your ${emailSite.name} payment didn't go through`}
    >
      <Eyebrow>Action required</Eyebrow>
      <Title>Your payment didn&apos;t go through</Title>
      <Paragraph>
        {customerName ? `Hi ${customerName},` : "Hi there,"} we tried to charge
        your payment method for {emailSite.name}
        {planName ? ` ${planName}` : ""} but it didn&apos;t go through. This
        usually means the card expired or was declined.
      </Paragraph>
      <Callout tone="danger" title="Payment failed">
        Update your payment method to keep your subscription active and avoid
        any interruption to your service.
      </Callout>
      {amount || planName ? (
        <DetailTable>
          {planName ? <DetailRow label="Plan" value={planName} /> : null}
          {amount ? (
            <DetailRow label="Amount due" value={amount} emphasize last />
          ) : null}
        </DetailTable>
      ) : null}
      <EmailButton href={updatePaymentUrl}>Update payment method</EmailButton>
      <LinkFallback url={updatePaymentUrl} />
      <Paragraph muted small style={{ margin: 0 }}>
        {nextAttempt
          ? `We'll automatically try again on ${nextAttempt}. `
          : ""}
        Need a hand? Reply to this email or contact {emailSite.supportEmail}.
      </Paragraph>
    </EmailLayout>
  );
}

PaymentFailedEmail.PreviewProps = {
  planName: "Pro",
  amount: "$19.00",
  customerName: "Alex",
  updatePaymentUrl: "https://invoice.stripe.com/i/preview-pay",
  nextAttempt: "July 19, 2026",
} satisfies PaymentFailedEmailProps;

export default PaymentFailedEmail;
