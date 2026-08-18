/**
 * Subscription receipt. Sent when an invoice is paid (Stripe `invoice.paid`),
 * confirming the charge and linking to the hosted invoice.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Callout,
  DetailRow,
  DetailTable,
  EmailButton,
  Eyebrow,
  Paragraph,
  Title,
} from "./_components/ui";

export interface SubscriptionReceiptEmailProps {
  /** Plan display name, e.g. "Pro". */
  planName: string;
  /** Pre-formatted amount, e.g. "$19.00". */
  amount: string;
  /** Billing cadence label, e.g. "Monthly" / "Yearly". */
  intervalLabel?: string | null;
  /** Recipient display name. */
  customerName?: string | null;
  /** Invoice number, e.g. "F1A2B3-0001". */
  invoiceNumber?: string | null;
  /** Pre-formatted date the invoice was paid. */
  paidOn?: string | null;
  /** Pre-formatted current billing period, e.g. "Jul 16 – Aug 16, 2026". */
  billingPeriod?: string | null;
  /** Stripe-hosted invoice / receipt URL. */
  invoiceUrl?: string | null;
  /** In-app billing page URL (fallback CTA). */
  manageBillingUrl?: string | null;
}

export function SubscriptionReceiptEmail({
  planName,
  amount,
  intervalLabel,
  customerName,
  invoiceNumber,
  paidOn,
  billingPeriod,
  invoiceUrl,
  manageBillingUrl,
}: SubscriptionReceiptEmailProps) {
  const ctaHref = invoiceUrl || manageBillingUrl;
  const ctaLabel = invoiceUrl ? "View invoice" : "Manage billing";
  return (
    <EmailLayout
      preview={`Your ${emailSite.name} receipt — ${amount} for ${planName}`}
    >
      <Eyebrow>Payment receipt</Eyebrow>
      <Title>Thanks for your payment</Title>
      <Paragraph>
        {customerName ? `Hi ${customerName},` : "Hi there,"} we&apos;ve received
        your payment for {emailSite.name} {planName}. Here are the details for
        your records.
      </Paragraph>
      <Callout tone="success" title={`Payment received — ${amount}`}>
        Your {planName} subscription is active and up to date.
      </Callout>
      <DetailTable>
        <DetailRow label="Plan" value={planName} />
        <DetailRow
          label="Amount"
          value={
            intervalLabel ? `${amount} · ${intervalLabel}` : amount
          }
          emphasize
        />
        {invoiceNumber ? (
          <DetailRow label="Invoice" value={invoiceNumber} />
        ) : null}
        {paidOn ? <DetailRow label="Paid on" value={paidOn} /> : null}
        {billingPeriod ? (
          <DetailRow label="Billing period" value={billingPeriod} last />
        ) : null}
      </DetailTable>
      {ctaHref ? (
        <EmailButton href={ctaHref}>{ctaLabel}</EmailButton>
      ) : null}
      <Paragraph muted small style={{ margin: 0 }}>
        Questions about this charge? Reply to this email or contact us at{" "}
        {emailSite.supportEmail}.
      </Paragraph>
    </EmailLayout>
  );
}

SubscriptionReceiptEmail.PreviewProps = {
  planName: "Pro",
  amount: "$19.00",
  intervalLabel: "Monthly",
  customerName: "Alex",
  invoiceNumber: "F1A2B3-0001",
  paidOn: "July 16, 2026",
  billingPeriod: "Jul 16 – Aug 16, 2026",
  invoiceUrl: "https://invoice.stripe.com/i/preview",
  manageBillingUrl: "https://nextstarter.example/dashboard/billing",
} satisfies SubscriptionReceiptEmailProps;

export default SubscriptionReceiptEmail;
