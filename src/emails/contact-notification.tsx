/**
 * Internal contact notification. Sent to the ops inbox when a new contact
 * message arrives so the team can respond (reply-to is set to the sender).
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  DetailRow,
  DetailTable,
  Eyebrow,
  Multiline,
  Panel,
  Paragraph,
  Title,
} from "./_components/ui";

export interface ContactNotificationEmailProps {
  /** Sender's name. */
  name: string;
  /** Sender's email (reply-to target). */
  email: string;
  /** Subject line. */
  subject: string;
  /** Message body (multi-line, preserved). */
  message: string;
}

export function ContactNotificationEmail({
  name,
  email,
  subject,
  message,
}: ContactNotificationEmailProps) {
  return (
    <EmailLayout preview={`New contact message from ${name} — ${subject}`}>
      <Eyebrow>New contact message</Eyebrow>
      <Title>{subject}</Title>
      <DetailTable>
        <DetailRow label="From" value={name} />
        <DetailRow label="Email" value={email} last />
      </DetailTable>
      <Panel>
        <Multiline text={message} />
      </Panel>
      <Paragraph muted small style={{ margin: 0 }}>
        Reply directly to this email to respond to {name}, or open the admin
        contact inbox at {emailSite.url}/admin/contact.
      </Paragraph>
    </EmailLayout>
  );
}

ContactNotificationEmail.PreviewProps = {
  name: "Sam Taylor",
  email: "sam.taylor@example.com",
  subject: "Question about the Team plan",
  message:
    "Hi there,\n\nWe're evaluating NextStarter for a 12-person team. Does the Team plan support SSO and per-seat billing?\n\nThanks!",
} satisfies ContactNotificationEmailProps;

export default ContactNotificationEmail;
