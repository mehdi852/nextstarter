"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, Send } from "lucide-react";

import {
  replyToContactMessageAction,
  updateContactStatusAction,
} from "@/app/admin/actions";
import {
  CONTACT_STATUSES,
  contactStatusLabel,
  type ContactStatusValue,
} from "@/lib/validations/admin";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

/**
 * Actions panel for a single contact message.
 *
 * Phase 13 replaced the Phase 11 `mailto:`-only seam with a Resend-backed reply:
 * "Send reply" emails the sender via `replyToContactMessageAction`, marks the
 * thread RESPONDED, and (for registered senders) writes an in-app notification —
 * all audited. The status Select remains for manual triage (Spam / Closed / …),
 * and a `mailto:` link is kept as a fallback for replying from your own client.
 */
export function ContactStatusActions({
  id,
  email,
  subject,
  currentStatus,
}: {
  id: string;
  email: string;
  subject: string | null;
  currentStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [reply, setReply] = useState("");
  const [savingStatus, startSaveStatus] = useTransition();
  const [sending, startSend] = useTransition();

  const updateStatus = () => {
    startSaveStatus(async () => {
      const result = await updateContactStatusAction(id, {
        status: status as ContactStatusValue,
      });
      if (result.ok) {
        toast.success(result.message ?? "Updated.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not update.");
      }
    });
  };

  const sendReply = () => {
    startSend(async () => {
      const result = await replyToContactMessageAction(id, { body: reply });
      if (result.ok) {
        toast.success(result.message ?? "Reply sent.");
        setReply("");
        setStatus("RESPONDED");
        router.refresh();
      } else {
        toast.error(
          result.message ??
            result.fieldErrors?.body?.[0] ??
            "Could not send the reply.",
        );
      }
    });
  };

  const mailtoHref = `mailto:${email}?subject=${encodeURIComponent(
    subject ? `Re: ${subject}` : "Re: your message",
  )}`;

  return (
    <div className="space-y-5">
      {/* Reply composer (Resend-backed) */}
      <div className="space-y-2">
        <Label htmlFor="contact-reply">Reply to {email}</Label>
        <Textarea
          id="contact-reply"
          rows={5}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          disabled={sending}
          placeholder="Write your reply…"
          maxLength={5000}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            loading={sending}
            disabled={reply.trim().length < 10}
            onClick={sendReply}
          >
            <Send /> Send reply
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href={mailtoHref}>
              <Mail /> Open in mail client
            </a>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Sends the reply by email and marks this thread “Responded.” Delivery
          uses Resend; while it&apos;s unconfigured the email is logged to the
          server console.
        </p>
      </div>

      <Separator />

      {/* Manual status override */}
      <div className="space-y-1.5">
        <Label htmlFor="contact-status">Status</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            id="contact-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={savingStatus}
            className="max-w-44"
          >
            {CONTACT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {contactStatusLabel(s)}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="outline"
            loading={savingStatus}
            disabled={status === currentStatus}
            onClick={updateStatus}
          >
            Update
          </Button>
        </div>
      </div>
    </div>
  );
}
