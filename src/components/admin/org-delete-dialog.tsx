"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { deleteOrganizationAction } from "@/app/admin/actions";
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
import { toast } from "@/components/ui/toast";

/**
 * Admin org deletion: type-the-slug confirmation. The action re-checks
 * `requireAdmin()`, runs the Phase 9 teardown seam
 * (`cancelSubscriptionsForOrganization`), cascade-deletes, and writes an audit
 * entry. On success, returns to the orgs list.
 */
export function OrgDeleteDialog({
  organizationId,
  name,
  slug,
}: {
  organizationId: string;
  name: string;
  slug: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [pending, startTransition] = useTransition();

  const remove = () => {
    startTransition(async () => {
      const result = await deleteOrganizationAction(organizationId);
      if (result.ok) {
        toast.success(result.message ?? "Organization deleted.");
        setOpen(false);
        router.push("/admin/organizations");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not delete organization.");
      }
    });
  };

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Trash2 /> Delete organization
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete “{name}”?</DialogTitle>
            <DialogDescription>
              This permanently removes the organization, its memberships,
              invitations, posts, and subscriptions. Type{" "}
              <span className="font-mono font-semibold text-foreground">{slug}</span>{" "}
              to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label={`Type ${slug} to confirm`}
            placeholder={slug}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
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
              disabled={confirm !== slug}
              onClick={remove}
            >
              Delete organization
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
