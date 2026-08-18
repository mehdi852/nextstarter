/**
 * Generic notification email (Phase 15). The reusable fan-out template for
 * `createNotification({ email: true })` — used for events that don't already
 * have a dedicated transactional template (e.g. a new member joining an org, or
 * a moderation notice). Its content mirrors the in-app notification (title +
 * body + deep link) so both channels stay consistent.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  Eyebrow,
  LinkFallback,
  Multiline,
  Panel,
  Paragraph,
  Title,
  EmailButton,
} from "./_components/ui";

export interface NotificationEmailProps {
  /** Notification title (matches the in-app row). */
  title: string;
  /** Optional longer body text. */
  body?: string | null;
  /** Recipient display name for the greeting. */
  name?: string | null;
  /** Absolute deep-link URL for the CTA. */
  url?: string | null;
  /** CTA button label (defaults to "View in {app}"). */
  ctaLabel?: string | null;
  /** Category eyebrow label, e.g. "Organization" / "Billing". */
  categoryLabel?: string | null;
}

export function NotificationEmail({
  title,
  body,
  name,
  url,
  ctaLabel,
  categoryLabel,
}: NotificationEmailProps) {
  const label = ctaLabel || `View in ${emailSite.name}`;
  return (
    <EmailLayout preview={title}>
      <Eyebrow>{categoryLabel || "Notification"}</Eyebrow>
      <Title>{title}</Title>
      <Paragraph>
        {name ? `Hi ${name},` : "Hi there,"} you have a new notification from{" "}
        {emailSite.name}.
      </Paragraph>
      {body ? (
        <Panel>
          <Multiline text={body} />
        </Panel>
      ) : null}
      {url ? <EmailButton href={url}>{label}</EmailButton> : null}
      {url ? <LinkFallback url={url} /> : null}
      <Paragraph muted small style={{ margin: 0 }}>
        You can manage which notifications reach your inbox from your{" "}
        {emailSite.name} notification settings.
      </Paragraph>
    </EmailLayout>
  );
}

NotificationEmail.PreviewProps = {
  title: "Jordan joined Acme Inc.",
  body: "Jordan Lee (jordan@example.com) accepted your invitation and is now a member of Acme Inc.",
  name: "Alex",
  url: "https://nextstarter.example/dashboard/organizations/acme/members",
  ctaLabel: "View members",
  categoryLabel: "Organization",
} satisfies NotificationEmailProps;

export default NotificationEmail;
