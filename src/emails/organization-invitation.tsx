/**
 * Organization-invitation template. Sent when a member invites someone to their
 * organization; the recipient accepts (or declines) via the tokenized link.
 */
import { emailSite } from "./_components/brand";
import { EmailLayout } from "./_components/base-layout";
import {
  DetailRow,
  DetailTable,
  EmailButton,
  Eyebrow,
  LinkFallback,
  Paragraph,
  Title,
} from "./_components/ui";

export interface OrganizationInvitationEmailProps {
  /** Absolute accept-invitation link (carries the invite token). */
  inviteUrl: string;
  /** Organization the recipient is invited to join. */
  organizationName: string;
  /** Who sent the invite (display name), if known. */
  inviterName?: string | null;
  /** Role the invite grants, e.g. "Admin" / "Member". */
  role?: string | null;
  /** Human-friendly link lifetime, e.g. "7 days". */
  expiresIn?: string;
}

export function OrganizationInvitationEmail({
  inviteUrl,
  organizationName,
  inviterName,
  role,
  expiresIn = "7 days",
}: OrganizationInvitationEmailProps) {
  const who = inviterName ? `${inviterName} invited you` : "You've been invited";
  return (
    <EmailLayout
      preview={`${who} to join ${organizationName} on ${emailSite.name}`}
    >
      <Eyebrow>Team invitation</Eyebrow>
      <Title>Join {organizationName}</Title>
      <Paragraph>
        {who} to collaborate in <strong>{organizationName}</strong> on{" "}
        {emailSite.name}. Accept the invitation to get started.
      </Paragraph>
      <DetailTable>
        <DetailRow label="Organization" value={organizationName} />
        <DetailRow label="Role" value={role || "Member"} last />
      </DetailTable>
      <EmailButton href={inviteUrl}>Accept invitation</EmailButton>
      <LinkFallback url={inviteUrl} />
      <Paragraph muted small style={{ margin: 0 }}>
        This invitation expires in {expiresIn}. If you weren&apos;t expecting it,
        you can ignore this email.
      </Paragraph>
    </EmailLayout>
  );
}

OrganizationInvitationEmail.PreviewProps = {
  inviteUrl: "https://nextstarter.example/invitations/preview-invite-token",
  organizationName: "Acme Studio",
  inviterName: "Jordan Rivera",
  role: "Admin",
  expiresIn: "7 days",
} satisfies OrganizationInvitationEmailProps;

export default OrganizationInvitationEmail;
