"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogOut, Trash2 } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import {
  deleteOrganizationAction,
  leaveOrganizationAction,
} from "@/app/dashboard/organizations/actions";
import {
  deleteOrganizationSchema,
  type DeleteOrganizationInput,
} from "@/lib/validations/organization";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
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
import { toast } from "@/components/ui/toast";

/**
 * Organization danger zone: leave (blocked for the last owner, server-side) and
 * delete (OWNER only, type-to-confirm). Both clear the active org in the JWT
 * when it was the one acted on, then return to the organizations list.
 */
export function OrgDangerZone({
  organizationId,
  slug,
  canDelete,
}: {
  organizationId: string;
  slug: string;
  canDelete: boolean;
}) {
  return (
    <div className="space-y-4">
      <LeaveOrganization organizationId={organizationId} />
      {canDelete ? (
        <DeleteOrganization organizationId={organizationId} slug={slug} />
      ) : null}
    </div>
  );
}

function LeaveOrganization({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const { update } = useSession();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const leave = () => {
    startTransition(async () => {
      const result = await leaveOrganizationAction(organizationId);
      if (result.ok) {
        if (result.activeOrg) await update({ activeOrgId: result.activeOrg.id });
        toast.success(result.message ?? "You left the organization.");
        setOpen(false);
        router.push("/dashboard/organizations");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not leave the organization.");
      }
    });
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-display text-base font-semibold text-foreground">
          Leave organization
        </h3>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Remove yourself from this organization. The last owner must transfer
          ownership or delete it instead.
        </p>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="shrink-0">
            <LogOut /> Leave
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Leave this organization?</DialogTitle>
            <DialogDescription>
              You&apos;ll lose access to its members and content. You can rejoin
              later only if you&apos;re invited again.
            </DialogDescription>
          </DialogHeader>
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
              onClick={leave}
            >
              Leave organization
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DeleteOrganization({
  organizationId,
  slug,
}: {
  organizationId: string;
  slug: string;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [confirmText, setConfirmText] = useState("");

  const form = useForm<DeleteOrganizationInput>({
    resolver: zodResolver(deleteOrganizationSchema),
    defaultValues: { confirmation: "" },
  });

  const canDelete = confirmText === slug;

  const onSubmit = (values: DeleteOrganizationInput) => {
    startTransition(async () => {
      const result = await deleteOrganizationAction(organizationId, values);
      if (result.ok) {
        if (result.activeOrg) await update({ activeOrgId: result.activeOrg.id });
        toast.success(result.message ?? "Organization deleted.");
        setOpen(false);
        router.push("/dashboard/organizations");
        router.refresh();
      } else {
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof DeleteOrganizationInput, {
            message: messages[0],
          });
        }
        if (result.message) toast.error(result.message);
      }
    });
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-display text-base font-semibold text-foreground">
          Delete organization
        </h3>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Permanently delete this organization, its memberships, invitations, and
          content. This cannot be undone.
        </p>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="destructive" className="shrink-0">
            <Trash2 /> Delete
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this organization</DialogTitle>
            <DialogDescription>
              This permanently deletes the organization and cancels any active
              subscription. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="confirmation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Type <span className="font-mono">{slug}</span> to confirm
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        placeholder={slug}
                        {...field}
                        onChange={(event) => {
                          field.onChange(event);
                          setConfirmText(event.target.value);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="ghost">
                    Cancel
                  </Button>
                </DialogClose>
                <Button
                  type="submit"
                  variant="destructive"
                  loading={pending}
                  disabled={!canDelete}
                >
                  Delete organization
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
