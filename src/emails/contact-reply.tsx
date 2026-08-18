/**
 * Team reply to a contact message, composed from the admin inbox and delivered
 * to the original sender. Optionally quotes their original message.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Divider,
  Eyebrow,
  Multiline,
  Panel,
  Paragraph,
  Title,
} from "./_components/ui";

export interface ContactReplyEmailProps {
  /** Recipient's name. */
  name: string;
  /** The reply body (multi-line, preserved). */
  body: string;
  /** The recipient's original message, quoted back for context. */
  originalMessage?: string | null;
}

export function ContactReplyEmail({
  name,
  body,
  originalMessage,
}: ContactReplyEmailProps) {
  return (
    <EmailLayout preview={`A reply from the ${emailSite.name} team`}>
      <Eyebrow>Reply from our team</Eyebrow>
      <Title>We got back to you</Title>
      <Paragraph>Hi {name},</Paragraph>
      <Multiline
        text={body}
        style={{ margin: "0 0 16px", fontSize: "15px", lineHeight: "24px" }}
      />
      <Paragraph style={{ margin: 0 }}>— The {emailSite.name} team</Paragraph>
      {originalMessage ? (
        <>
          <Divider />
          <Paragraph muted small style={{ margin: "0 0 8px" }}>
            Your original message:
          </Paragraph>
          <Panel>
            <Multiline
              text={originalMessage}
              style={{ fontSize: "13px", lineHeight: "20px", color: "#69645d" }}
            />
          </Panel>
        </>
      ) : null}
    </EmailLayout>
  );
}

ContactReplyEmail.PreviewProps = {
  name: "Sam Taylor",
  body: "Hi Sam,\n\nGreat question! The Team plan includes SSO and per-seat billing, and you can add or remove seats at any time.\n\nHappy to jump on a quick call if that's easier.",
  originalMessage:
    "Hi there, does the Team plan support SSO and per-seat billing?",
} satisfies ContactReplyEmailProps;

export default ContactReplyEmail;
