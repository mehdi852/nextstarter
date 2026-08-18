"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CircleCheckBig,
  CircleSlash,
  Eye,
  EyeOff,
  Flag,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";

import { formatDate } from "@/lib/utils";
import {
  dismissReportAction,
  hidePostAction,
  resolveReportAction,
  suspendUserAction,
  unhidePostAction,
  warnUserAction,
} from "@/app/moderation/actions";
import {
  reportReasonLabel,
  reportStatusBadgeVariant,
  reportStatusLabel,
  type ModerationActionResult,
} from "@/lib/validations/moderation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export interface ReportCardData {
  id: string;
  reason: string;
  status: string;
  details: string | null;
  createdAt: string | Date;
  resolutionNote: string | null;
  resolvedAt: string | Date | null;
  reporterLabel: string;
  resolvedByLabel: string | null;
  post: {
    id: string;
    title: string;
    content: string | null;
    status: string;
    authorId: string;
    authorLabel: string;
    authorRole: string;
    organizationName: string | null;
    reportCount: number;
  };
  /** Server-computed: may the viewer warn/suspend this post's author? */
  canSanctionAuthor: boolean;
}

type DialogKind = "warn" | "suspend" | "resolve" | "dismiss" | null;

export function ReportCard({ report }: { report: ReportCardData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialog, setDialog] = useState<DialogKind>(null);

  const [warnMessage, setWarnMessage] = useState("");
  const [suspendDays, setSuspendDays] = useState("");
  const [suspendReason, setSuspendReason] = useState("");
  const [note, setNote] = useState("");

  const isOpen = report.status === "OPEN";
  const post = report.post;
  const isHidden = post.status === "HIDDEN";
  const isRemoved = post.status === "REMOVED";

  const run = (
    action: () => Promise<ModerationActionResult>,
    onDone?: () => void,
  ) => {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        toast.success(result.message ?? "Done.");
        onDone?.();
        router.refresh();
      } else {
        toast.error(result.message ?? "Something went wrong.");
      }
    });
  };

  const closeDialog = () => setDialog(null);

  return (
    <article className="rounded-xl border bg-card p-4 shadow-xs sm:p-5">
      {/* Header: reason + status + report count */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="gap-1">
          <Flag className="size-3.5" />
          {reportReasonLabel(report.reason)}
        </Badge>
        <Badge variant={reportStatusBadgeVariant(report.status)}>
          {reportStatusLabel(report.status)}
        </Badge>
        {isHidden ? <Badge variant="warning">Content hidden</Badge> : null}
        {isRemoved ? <Badge variant="destructive">Removed</Badge> : null}
        {post.reportCount > 1 ? (
          <Badge variant="secondary">{post.reportCount} reports</Badge>
        ) : null}
        <span className="ml-auto text-xs text-muted-foreground">
          {formatDate(report.createdAt, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </span>
      </div>

      {/* Reported content */}
      <div className="mt-3 rounded-lg border bg-background p-3">
        <p className="font-medium text-foreground">{post.title}</p>
        {post.content ? (
          <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-sm text-muted-foreground">
            {post.content}
          </p>
        ) : (
          <p className="mt-1 text-sm italic text-muted-foreground">No body.</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          by <span className="text-foreground">{post.authorLabel}</span>
          {post.authorRole !== "USER" ? (
            <Badge variant="info" className="ml-1.5">
              {post.authorRole}
            </Badge>
          ) : null}
          {post.organizationName ? <> · {post.organizationName}</> : <> · Personal</>}
        </p>
      </div>

      {/* Report meta */}
      <dl className="mt-3 grid gap-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted-foreground">Reported by</dt>
          <dd className="text-foreground">{report.reporterLabel}</dd>
        </div>
        {report.details ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted-foreground">Details</dt>
            <dd className="text-foreground">{report.details}</dd>
          </div>
        ) : null}
        {!isOpen ? (
          <div className="flex gap-2">
            <dt className="text-muted-foreground">
              {report.status === "RESOLVED" ? "Resolved by" : "Dismissed by"}
            </dt>
            <dd className="text-foreground">
              {report.resolvedByLabel ?? "—"}
              {report.resolvedAt ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {formatDate(report.resolvedAt)}
                </span>
              ) : null}
            </dd>
          </div>
        ) : null}
        {report.resolutionNote ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted-foreground">Note</dt>
            <dd className="text-foreground">{report.resolutionNote}</dd>
          </div>
        ) : null}
      </dl>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
        {isHidden ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || isRemoved}
            onClick={() => run(() => unhidePostAction(post.id))}
          >
            <Eye /> Unhide content
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || isRemoved}
            onClick={() => run(() => hidePostAction(post.id))}
          >
            <EyeOff /> Hide content
          </Button>
        )}

        {report.canSanctionAuthor ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => setDialog("warn")}
            >
              <TriangleAlert /> Warn author
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => setDialog("suspend")}
            >
              <ShieldAlert /> Suspend author
            </Button>
          </>
        ) : null}

        {isOpen ? (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => setDialog("dismiss")}
            >
              <CircleSlash /> Dismiss
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => setDialog("resolve")}
            >
              <CircleCheckBig /> Resolve
            </Button>
          </div>
        ) : null}
      </div>

      {/* Warn dialog */}
      <Dialog open={dialog === "warn"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Warn {post.authorLabel}</DialogTitle>
            <DialogDescription>
              Sends the author an in-app moderation notice. Recorded in the audit
              log.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor={`warn-${report.id}`}>Warning message</Label>
            <Textarea
              id={`warn-${report.id}`}
              rows={3}
              maxLength={1000}
              placeholder="Explain what needs to change…"
              value={warnMessage}
              onChange={(e) => setWarnMessage(e.target.value)}
            />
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
              disabled={warnMessage.trim().length < 3}
              onClick={() =>
                run(
                  () => warnUserAction(post.authorId, { message: warnMessage }),
                  () => {
                    closeDialog();
                    setWarnMessage("");
                  },
                )
              }
            >
              Send warning
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend dialog */}
      <Dialog open={dialog === "suspend"} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {post.authorLabel}</DialogTitle>
            <DialogDescription>
              The author is signed out everywhere and blocked from gated actions
              until reinstated. Leave the duration empty for an indefinite
              suspension.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor={`suspend-days-${report.id}`}>Duration (days)</Label>
              <Input
                id={`suspend-days-${report.id}`}
                type="number"
                min={1}
                max={3650}
                inputMode="numeric"
                placeholder="Indefinite"
                value={suspendDays}
                onChange={(e) => setSuspendDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`suspend-reason-${report.id}`}>Reason (optional)</Label>
              <Textarea
                id={`suspend-reason-${report.id}`}
                rows={3}
                maxLength={500}
                placeholder="Shared with the user and recorded in the audit log."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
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
              variant="destructive"
              loading={pending}
              onClick={() =>
                run(
                  () =>
                    suspendUserAction(post.authorId, {
                      durationDays: suspendDays ? Number(suspendDays) : undefined,
                      reason: suspendReason || undefined,
                    }),
                  () => {
                    closeDialog();
                    setSuspendDays("");
                    setSuspendReason("");
                  },
                )
              }
            >
              Suspend author
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resolve / Dismiss dialog (shared note field) */}
      <Dialog
        open={dialog === "resolve" || dialog === "dismiss"}
        onOpenChange={(o) => !o && closeDialog()}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialog === "dismiss" ? "Dismiss report" : "Resolve report"}
            </DialogTitle>
            <DialogDescription>
              {dialog === "dismiss"
                ? "Close this report without action (e.g. not a violation)."
                : "Close this report as actioned. Hide the content or sanction the author first if needed."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor={`note-${report.id}`}>Note (optional)</Label>
            <Textarea
              id={`note-${report.id}`}
              rows={3}
              maxLength={1000}
              placeholder="Recorded on the report + audit log."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant={dialog === "dismiss" ? "outline" : "default"}
              loading={pending}
              onClick={() => {
                const kind = dialog;
                run(
                  () =>
                    kind === "dismiss"
                      ? dismissReportAction(report.id, { note: note || undefined })
                      : resolveReportAction(report.id, { note: note || undefined }),
                  () => {
                    closeDialog();
                    setNote("");
                  },
                );
              }}
            >
              {dialog === "dismiss" ? "Dismiss report" : "Resolve report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
