import "server-only";

import { createElement, type ReactElement } from "react";

import { render } from "@react-email/components";
import { Resend } from "resend";

import {
  ContactAutoReplyEmail,
  ContactNotificationEmail,
  ContactReplyEmail,
  NotificationEmail,
  OrganizationInvitationEmail,
  PasswordResetEmail,
  PaymentFailedEmail,
  SubscriptionReceiptEmail,
  VerifyEmail,
} from "@/emails";
import { env } from "@/lib/env";
import { siteConfig } from "@/lib/site";
import {
  CATEGORY_LABEL,
  type NotificationCategory,
} from "@/lib/notifications-shared";

/**
 * Transactional email (Phase 14 — Resend + React Email).
 *
 * `sendEmail()` is the single send primitive. Every `send*Email` helper renders a
 * React Email template (`src/emails/*`) to HTML **and** a plain-text fallback via
 * `@react-email/render`, then hands both to `sendEmail()`. The public helper
 * signatures are unchanged from earlier phases, so all existing call sites keep
 * working — only the message bodies are now branded templates.
 *
 * If `RESEND_API_KEY` is not set (common in local dev), emails are NOT sent —
 * they are logged to the server console (including any action link, which lives
 * in the plain-text body) so every flow remains testable without a provider.
 * This is intentional: the feature is built end-to-end and degrades to console
 * output rather than failing.
 */

/** Default sender. Override with EMAIL_FROM (must be on a Resend-verified domain
 *  in production). `onboarding@resend.dev` is Resend's ready-to-use test sender. */
const DEFAULT_FROM = env.EMAIL_FROM ?? `${siteConfig.name} <onboarding@resend.dev>`;
/** Default Reply-To — where replies land unless a send overrides it. */
const DEFAULT_REPLY_TO = env.EMAIL_REPLY_TO ?? siteConfig.supportEmail;

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  from?: string;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  replyTo,
  from = DEFAULT_FROM,
}: SendEmailOptions): Promise<{ sent: boolean; id?: string }> {
  const finalReplyTo = replyTo ?? DEFAULT_REPLY_TO;

  if (!resend) {
    // Dev fallback — surface the email (and any link inside it) in the console.
    console.info(
      [
        "",
        "──────────── ✉  EMAIL (dev: RESEND_API_KEY not set) ────────────",
        `From:     ${from}`,
        `To:       ${Array.isArray(to) ? to.join(", ") : to}`,
        `Reply-To: ${finalReplyTo}`,
        `Subject:  ${subject}`,
        text ? `Text:\n${text}` : `HTML:\n${html}`,
        "───────────────────────────────────────────────────────────────",
        "",
      ].join("\n"),
    );
    return { sent: false };
  }

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
    ...(text ? { text } : {}),
    ...(finalReplyTo ? { replyTo: finalReplyTo } : {}),
  });

  if (error) {
    // Never throw into a user flow just because email delivery failed — log and
    // report non-fatally so the user isn't stranded mid-signup.
    console.error("[mail] Resend send failed:", error);
    return { sent: false };
  }
  return { sent: true, id: data?.id };
}

// --- Rendering ---------------------------------------------------------------

/** Render a React Email template to `{ html, text }` (text = plain-text fallback). */
async function renderEmail(
  node: ReactElement,
): Promise<{ html: string; text: string }> {
  const [html, text] = await Promise.all([
    render(node),
    render(node, { plainText: true }),
  ]);
  return { html, text };
}

/** Format a date value for email display (e.g. "Jul 16, 2026"), or null. */
function formatEmailDate(
  value: Date | string | number | null | undefined,
): string | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/** Format a billing period as "Jul 16 – Aug 16, 2026" (or a single date). */
function formatBillingPeriod(
  start: Date | string | number | null | undefined,
  end: Date | string | number | null | undefined,
): string | null {
  const s = formatEmailDate(start);
  const e = formatEmailDate(end);
  if (s && e) return `${s} – ${e}`;
  return s ?? e ?? null;
}

// --- Auth emails -------------------------------------------------------------

export async function sendVerificationEmail(email: string, verifyUrl: string) {
  const { html, text } = await renderEmail(
    createElement(VerifyEmail, { verifyUrl }),
  );
  return sendEmail({
    to: email,
    subject: `Confirm your email address`,
    html,
    text,
  });
}

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const { html, text } = await renderEmail(
    createElement(PasswordResetEmail, { resetUrl, expiresIn: "1 hour" }),
  );
  return sendEmail({
    to: email,
    subject: "Reset your password",
    html,
    text,
  });
}

export async function sendOrganizationInviteEmail(
  email: string,
  inviteUrl: string,
  options: { organizationName: string; inviterName?: string | null; role?: string },
) {
  const { organizationName, inviterName, role } = options;
  const { html, text } = await renderEmail(
    createElement(OrganizationInvitationEmail, {
      inviteUrl,
      organizationName,
      inviterName,
      role,
    }),
  );
  return sendEmail({
    to: email,
    subject: `You've been invited to join ${organizationName}`,
    html,
    text,
  });
}

// --- Billing emails ----------------------------------------------------------
//
// Wired from the Stripe webhook (Phase 10): `invoice.paid` -> receipt,
// `invoice.payment_failed` -> dunning. Both degrade to console output when
// RESEND_API_KEY is unset and never throw into the webhook handler.

export interface SubscriptionReceiptPayload {
  to: string;
  /** Plan display name, e.g. "Pro". */
  planName: string;
  /** Pre-formatted amount, e.g. "$19.00". */
  amount: string;
  /** Billing cadence label, e.g. "Monthly" / "Yearly". */
  intervalLabel?: string | null;
  customerName?: string | null;
  invoiceNumber?: string | null;
  paidOn?: Date | string | number | null;
  periodStart?: Date | string | number | null;
  periodEnd?: Date | string | number | null;
  invoiceUrl?: string | null;
  manageBillingUrl?: string | null;
}

export async function sendSubscriptionReceiptEmail(
  payload: SubscriptionReceiptPayload,
) {
  const { html, text } = await renderEmail(
    createElement(SubscriptionReceiptEmail, {
      planName: payload.planName,
      amount: payload.amount,
      intervalLabel: payload.intervalLabel,
      customerName: payload.customerName,
      invoiceNumber: payload.invoiceNumber,
      paidOn: formatEmailDate(payload.paidOn),
      billingPeriod: formatBillingPeriod(payload.periodStart, payload.periodEnd),
      invoiceUrl: payload.invoiceUrl,
      manageBillingUrl:
        payload.manageBillingUrl ?? `${siteConfig.url}/dashboard/billing`,
    }),
  );
  return sendEmail({
    to: payload.to,
    subject: `Your ${payload.planName} receipt from ${siteConfig.name}`,
    html,
    text,
  });
}

export interface PaymentFailedPayload {
  to: string;
  planName?: string | null;
  /** Pre-formatted amount due, e.g. "$19.00". */
  amount?: string | null;
  customerName?: string | null;
  /** Hosted-invoice or billing-portal URL where the card can be updated. */
  updatePaymentUrl: string;
  nextAttempt?: Date | string | number | null;
}

export async function sendPaymentFailedEmail(payload: PaymentFailedPayload) {
  const { html, text } = await renderEmail(
    createElement(PaymentFailedEmail, {
      planName: payload.planName,
      amount: payload.amount,
      customerName: payload.customerName,
      updatePaymentUrl: payload.updatePaymentUrl,
      nextAttempt: formatEmailDate(payload.nextAttempt),
    }),
  );
  return sendEmail({
    to: payload.to,
    subject: `Action required: your ${siteConfig.name} payment didn't go through`,
    html,
    text,
  });
}

// --- Contact / support -------------------------------------------------------
//
// Phase 13 wires these three sends (team notification, submitter auto-reply, and
// the operator's reply from the admin inbox). The public signatures are stable;
// only the bodies are now React Email templates.

/** Where public contact-form notifications are delivered (ops inbox). */
export const CONTACT_INBOX_EMAIL = env.CONTACT_INBOX_EMAIL ?? siteConfig.supportEmail;

export interface ContactMessagePayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

/** Internal notification to the team when a new contact message is submitted. */
export async function sendContactNotificationEmail(payload: ContactMessagePayload) {
  const { name, email, subject, message } = payload;
  const { html, text } = await renderEmail(
    createElement(ContactNotificationEmail, { name, email, subject, message }),
  );
  return sendEmail({
    to: CONTACT_INBOX_EMAIL,
    replyTo: email, // let the team reply straight to the sender
    subject: `[Contact] ${subject}`,
    html,
    text,
  });
}

/** Auto-acknowledgement to the person who submitted the form. */
export async function sendContactAutoReplyEmail(payload: ContactMessagePayload) {
  const { name, email, subject, message } = payload;
  const { html, text } = await renderEmail(
    createElement(ContactAutoReplyEmail, { name, subject, message }),
  );
  return sendEmail({
    to: email,
    replyTo: CONTACT_INBOX_EMAIL,
    subject: `We received your message — ${subject}`,
    html,
    text,
  });
}

// --- Notifications (Phase 15) ------------------------------------------------
//
// The generic fan-out email for `createNotification({ email: true })`. Gated on
// the recipient's `NotificationPreference` by the caller; this helper only
// renders + sends. Relative deep links are resolved to absolute URLs for email.

/** Resolve a possibly-relative in-app path to an absolute URL for email CTAs. */
function absoluteUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = siteConfig.url.replace(/\/$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

export interface NotificationEmailPayload {
  to: string;
  title: string;
  body?: string | null;
  name?: string | null;
  /** In-app deep link (relative or absolute) — resolved to absolute for email. */
  url?: string | null;
  ctaLabel?: string | null;
  category?: NotificationCategory;
}

export async function sendNotificationEmail(payload: NotificationEmailPayload) {
  const { html, text } = await renderEmail(
    createElement(NotificationEmail, {
      title: payload.title,
      body: payload.body,
      name: payload.name,
      url: absoluteUrl(payload.url),
      ctaLabel: payload.ctaLabel,
      categoryLabel: payload.category ? CATEGORY_LABEL[payload.category] : null,
    }),
  );
  return sendEmail({
    to: payload.to,
    subject: payload.title,
    html,
    text,
  });
}

/** A team member's reply to a contact message, sent from the admin inbox. */
export async function sendContactReplyEmail(
  to: string,
  options: {
    name: string;
    subject: string | null;
    body: string;
    originalMessage?: string | null;
  },
) {
  const { name, subject, body, originalMessage } = options;
  const base = subject?.trim() || "your message";
  const replySubject = base.toLowerCase().startsWith("re:") ? base : `Re: ${base}`;
  const { html, text } = await renderEmail(
    createElement(ContactReplyEmail, { name, body, originalMessage }),
  );
  return sendEmail({
    to,
    replyTo: CONTACT_INBOX_EMAIL,
    subject: replySubject,
    html,
    text,
  });
}
