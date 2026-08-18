"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag } from "lucide-react";

import { reportPostAction } from "@/app/dashboard/posts/actions";
import {
  REPORT_REASON_OPTIONS,
  type ReportReasonValue,
} from "@/lib/validations/moderation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

/**
 * User-facing "Report" control for a post (Phase 12). Any signed-in user can
 * flag content they didn't author. Submits to `reportPostAction`, which
 * re-checks auth, blocks self-reports + duplicate OPEN reports, and files the
 * report for the moderation queue. On success the parent refreshes so the
 * button flips to a "Reported" state.
 */
export function ReportDialog({
  postId,
  postTitle,
}: {
  postId: string;
  postTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState<ReportReasonValue | "">("");
  const [details, setDetails] = useState("");

  const submit = () => {
    if (!reason) return;
    startTransition(async () => {
      const result = await reportPostAction(postId, {
        reason,
        details: details.trim() || undefined,
      });
      if (result.ok) {
        toast.success(result.message ?? "Reported.");
        setOpen(false);
        setReason("");
        setDetails("");
        router.refresh();
      } else {
        const firstFieldError = result.fieldErrors
          ? Object.values(result.fieldErrors)[0]?.[0]
          : undefined;
        toast.error(firstFieldError ?? result.message ?? "Could not submit report.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Report “${postTitle}”`}
        >
          <Flag />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Report content</DialogTitle>
          <DialogDescription>
            Flag “{postTitle}” for a moderator to review. Reports are confidential.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="report-reason">Reason</Label>
            <Select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReasonValue | "")}
            >
              <option value="" disabled>
                Choose a reason…
              </option>
              {REPORT_REASON_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label} — {r.hint}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-details">Details (optional)</Label>
            <Textarea
              id="report-details"
              rows={3}
              maxLength={1000}
              placeholder="Add any context that will help a moderator…"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="ghost">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            loading={pending}
            disabled={!reason}
            onClick={submit}
          >
            Submit report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
