/**
 * Contact-form auto-acknowledgement. Sent to the person who submitted the public
 * contact form, echoing their message so they know it was received.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Eyebrow,
  Multiline,
  Panel,
  Paragraph,
  Title,
} from "./_components/ui";

export interface ContactAutoReplyEmailProps {
  /** Sender's name. */
  name: string;
  /** Original subject line. */
  subject: string;
  /** Original message body (multi-line, preserved). */
  message: string;
}

export function ContactAutoReplyEmail({
  name,
  subject,
  message,
}: ContactAutoReplyEmailProps) {
  return (
    <EmailLayout preview={`We received your message — ${subject}`}>
      <Eyebrow>We&apos;re on it</Eyebrow>
      <Title>Thanks for reaching out</Title>
      <Paragraph>Hi {name},</Paragraph>
      <Paragraph>
        Thanks for contacting {emailSite.name}. We&apos;ve received your message
        and a member of our team will get back to you, usually within one
        business day.
      </Paragraph>
      <Paragraph muted small style={{ margin: "0 0 8px" }}>
        For your records, here&apos;s what you sent:
      </Paragraph>
      <Panel>
        <Paragraph style={{ margin: "0 0 8px", fontWeight: 600 }}>
          {subject}
        </Paragraph>
        <Multiline text={message} />
      </Panel>
      <Paragraph style={{ margin: 0 }}>— The {emailSite.name} team</Paragraph>
    </EmailLayout>
  );
}

ContactAutoReplyEmail.PreviewProps = {
  name: "Sam Taylor",
  subject: "Question about the Team plan",
  message:
    "Hi there,\n\nWe're evaluating NextStarter for a 12-person team. Does the Team plan support SSO and per-seat billing?\n\nThanks!",
} satisfies ContactAutoReplyEmailProps;

export default ContactAutoReplyEmail;
