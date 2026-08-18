"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crown } from "lucide-react";

import { transferOwnershipAction } from "@/app/dashboard/organizations/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
import { toast } from "@/components/ui/toast";

export type TransferCandidate = {
  membershipId: string;
  name: string | null;
  email: string;
};

/**
 * OWNER-only ownership transfer. Selecting a member and confirming performs an
 * atomic OWNER swap server-side (the outgoing owner becomes ADMIN).
 */
export function TransferOwnershipDialog({
  organizationId,
  candidates,
}: {
  organizationId: string;
  candidates: TransferCandidate[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const [pending, startTransition] = useTransition();

  const disabled = candidates.length === 0;

  const submit = () => {
    if (!selected) {
      toast.error("Select a member to transfer ownership to.");
      return;
    }
    startTransition(async () => {
      const result = await transferOwnershipAction(organizationId, {
        membershipId: selected,
      });
      if (result.ok) {
        toast.success(result.message ?? "Ownership transferred.");
        setOpen(false);
        setSelected("");
        router.refresh();
      } else {
        toast.error(
          result.message ??
            Object.values(result.fieldErrors ?? {}).flat()[0] ??
            "Could not transfer ownership.",
        );
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <Crown /> Transfer ownership
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer ownership</DialogTitle>
          <DialogDescription>
            The selected member becomes the new owner. You will become an admin.
            This takes effect immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="transfer-target">New owner</Label>
          <Select
            id="transfer-target"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="" disabled>
              Select a member…
            </option>
            {candidates.map((candidate) => (
              <option key={candidate.membershipId} value={candidate.membershipId}>
                {candidate.name ? `${candidate.name} (${candidate.email})` : candidate.email}
              </option>
            ))}
          </Select>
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
            disabled={!selected}
            onClick={submit}
          >
            Transfer ownership
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
