"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, ShieldCheck, Trash2, UserCheck } from "lucide-react";

import {
  banUserAction,
  reinstateUserAction,
  softDeleteUserAction,
  suspendUserAction,
  updateUserRoleAction,
} from "@/app/admin/actions";
import {
  PLATFORM_ROLES,
  platformRoleLabel,
  type AdminActionResult,
} from "@/lib/validations/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

/**
 * Admin controls for a single user: change platform role, suspend / ban /
 * reinstate, and soft-delete. Every button calls a Server Action that re-checks
 * `requireAdmin()`, re-runs the self / last-admin invariants, and writes an audit
 * entry — this component only collects input and reflects the result.
 */
export function UserManagePanel({
  userId,
  email,
  currentRole,
  currentStatus,
  isSelf,
}: {
  userId: string;
  email: string;
  currentRole: string;
  currentStatus: string;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [role, setRole] = useState(currentRole);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [banOpen, setBanOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [durationDays, setDurationDays] = useState("");
  const [suspendReason, setSuspendReason] = useState("");
  const [banReason, setBanReason] = useState("");
  const [confirmText, setConfirmText] = useState("");

  const run = (
    action: () => Promise<AdminActionResult>,
    onSuccess?: () => void,
  ) => {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        toast.success(result.message ?? "Done.");
        onSuccess?.();
        router.refresh();
      } else {
        toast.error(result.message ?? "Something went wrong.");
      }
    });
  };

  if (isSelf) {
    return (
      <Alert variant="info">
        <AlertDescription>
          This is your own account. Manage your role and security from{" "}
          <a
            href="/dashboard/settings"
            className="font-medium underline underline-offset-2"
          >
            Account settings
          </a>
          . Admin actions on your own account are disabled to prevent lockout.
        </AlertDescription>
      </Alert>
    );
  }

  const isDeleted = currentStatus === "DELETED";
  if (isDeleted) {
    return (
      <Alert variant="warning">
        <AlertDescription>
          This account has been deleted. No further actions are available.
        </AlertDescription>
      </Alert>
    );
  }

  const isActive = currentStatus === "ACTIVE";
  const isSuspended = currentStatus === "SUSPENDED";
  const isBanned = currentStatus === "BANNED";

  return (
    <div className="space-y-6">
      {/* Role */}
      <div className="space-y-2">
        <Label htmlFor="user-role">Platform role</Label>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            id="user-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            disabled={pending}
            className="max-w-48"
          >
            {PLATFORM_ROLES.map((r) => (
              <option key={r} value={r}>
                {platformRoleLabel(r)}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="outline"
            loading={pending}
            disabled={role === currentRole}
            onClick={() => run(() => updateUserRoleAction(userId, { role: role as (typeof PLATFORM_ROLES)[number] }))}
          >
            Save role
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Admin grants full platform access. Moderator unlocks the moderation
          tools. The last active admin can&apos;t be demoted.
        </p>
      </div>

      {/* Status actions */}
      <div className="space-y-2">
        <Label>Account status</Label>
        <div className="flex flex-wrap items-center gap-2">
          {(isActive || isSuspended) && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setSuspendOpen(true)}
            >
              <ShieldCheck /> {isSuspended ? "Update suspension" : "Suspend"}
            </Button>
          )}
          {(isActive || isSuspended) && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setBanOpen(true)}
            >
              <Ban /> Ban
            </Button>
          )}
          {(isSuspended || isBanned) && (
            <Button
              type="button"
              variant="outline"
              loading={pending}
              onClick={() => run(() => reinstateUserAction(userId))}
            >
              <UserCheck /> Reinstate
            </Button>
          )}
        </div>
      </div>

      {/* Danger zone */}
      <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <Label className="text-destructive">Delete account</Label>
        <p className="text-xs text-muted-foreground">
          Soft-deletes the account: cancels subscriptions, removes memberships and
          personal data, and scrubs PII. This can&apos;t be undone.
        </p>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={pending}
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 /> Delete account
        </Button>
      </div>

      {/* Suspend dialog */}
      <Dialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {email}</DialogTitle>
            <DialogDescription>
              The user is signed out everywhere and blocked from gated actions
              until reinstated. Leave the duration empty for an indefinite
              suspension.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="suspend-days">Duration (days)</Label>
              <Input
                id="suspend-days"
                type="number"
                min={1}
                max={3650}
                inputMode="numeric"
                placeholder="Indefinite"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="suspend-reason">Reason (optional)</Label>
              <Textarea
                id="suspend-reason"
                rows={3}
                maxLength={500}
                placeholder="Recorded in the audit log."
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
                    suspendUserAction(userId, {
                      durationDays: durationDays
                        ? Number(durationDays)
                        : undefined,
                      reason: suspendReason || undefined,
                    }),
                  () => {
                    setSuspendOpen(false);
                    setDurationDays("");
                    setSuspendReason("");
                  },
                )
              }
            >
              Suspend user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban dialog */}
      <Dialog open={banOpen} onOpenChange={setBanOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ban {email}</DialogTitle>
            <DialogDescription>
              A permanent block. The account keeps no session and can&apos;t sign
              back in. You can reinstate it later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="ban-reason">Reason (optional)</Label>
            <Textarea
              id="ban-reason"
              rows={3}
              maxLength={500}
              placeholder="Recorded in the audit log."
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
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
              variant="destructive"
              loading={pending}
              onClick={() =>
                run(
                  () => banUserAction(userId, { reason: banReason || undefined }),
                  () => {
                    setBanOpen(false);
                    setBanReason("");
                  },
                )
              }
            >
              Ban user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {email}?</DialogTitle>
            <DialogDescription>
              This soft-deletes the account and scrubs its data. Type{" "}
              <span className="font-mono font-semibold text-foreground">DELETE</span>{" "}
              to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="Type DELETE to confirm"
            placeholder="DELETE"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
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
              disabled={confirmText !== "DELETE"}
              onClick={() =>
                run(
                  () => softDeleteUserAction(userId),
                  () => {
                    setDeleteOpen(false);
                    setConfirmText("");
                    router.push("/admin/users");
                  },
                )
              }
            >
              Delete account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
