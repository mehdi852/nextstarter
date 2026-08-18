"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Flag, Pencil, Plus, Trash2 } from "lucide-react";

import { formatDate } from "@/lib/utils";
import {
  createFeatureFlagAction,
  deleteFeatureFlagAction,
  toggleFeatureFlagAction,
  updateFeatureFlagAction,
} from "@/app/admin/actions";
import type { AdminActionResult } from "@/lib/validations/admin";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export interface FlagView {
  id: string;
  key: string;
  name: string | null;
  description: string | null;
  enabled: boolean;
  rolloutPercentage: number;
  updatedAt: Date;
}

export function FeatureFlagsManager({ flags }: { flags: FlagView[] }) {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus /> New flag
        </Button>
      </div>

      {flags.length === 0 ? (
        <EmptyState
          icon={<Flag />}
          title="No feature flags yet"
          description="Create a flag to gate features behind a boolean or gradual rollout."
          action={
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus /> New flag
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border">
          {flags.map((flag) => (
            <FlagRow key={flag.id} flag={flag} />
          ))}
        </ul>
      )}

      <FlagFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        mode="create"
      />
    </div>
  );
}

function FlagRow({ flag }: { flag: FlagView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [enabled, setEnabled] = useState(flag.enabled);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggle = (next: boolean) => {
    setEnabled(next); // optimistic
    startTransition(async () => {
      const result = await toggleFeatureFlagAction(flag.id, next);
      if (result.ok) {
        toast.success(result.message ?? "Updated.");
        router.refresh();
      } else {
        setEnabled(!next); // revert
        toast.error(result.message ?? "Could not toggle.");
      }
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await deleteFeatureFlagAction(flag.id);
      if (result.ok) {
        toast.success(result.message ?? "Deleted.");
        setConfirmDelete(false);
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not delete.");
      }
    });
  };

  return (
    <li className="flex flex-wrap items-center gap-4 p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm text-foreground">
            {flag.key}
          </code>
          {flag.name ? (
            <span className="text-sm font-medium text-foreground">{flag.name}</span>
          ) : null}
          {flag.rolloutPercentage > 0 && flag.rolloutPercentage < 100 ? (
            <Badge variant="secondary">{flag.rolloutPercentage}% rollout</Badge>
          ) : null}
        </div>
        {flag.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{flag.description}</p>
        ) : null}
        <p className="mt-1 text-xs text-muted-foreground">
          Updated {formatDate(flag.updatedAt)}
        </p>
      </div>

      <Switch
        id={`flag-${flag.id}`}
        checked={enabled}
        disabled={pending}
        onChange={(e) => toggle(e.target.checked)}
        label={<span className="sr-only">Toggle {flag.key}</span>}
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Manage ${flag.key}`}
            disabled={pending}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={() => setConfirmDelete(true)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <FlagFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        flag={flag}
      />

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete “{flag.key}”?</DialogTitle>
            <DialogDescription>
              Removing this flag makes any code reading it fall back to its
              default. This can&apos;t be undone.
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
              onClick={remove}
            >
              Delete flag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

function FlagFormDialog({
  open,
  onOpenChange,
  mode,
  flag,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  flag?: FlagView;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [key, setKey] = useState(flag?.key ?? "");
  const [name, setName] = useState(flag?.name ?? "");
  const [description, setDescription] = useState(flag?.description ?? "");
  const [enabled, setEnabled] = useState(flag?.enabled ?? false);
  const [rollout, setRollout] = useState(String(flag?.rolloutPercentage ?? 0));
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const payload = {
        name: name || undefined,
        description: description || undefined,
        enabled,
        rolloutPercentage: Number(rollout) || 0,
      };
      const result: AdminActionResult =
        mode === "create"
          ? await createFeatureFlagAction({ key, ...payload })
          : await updateFeatureFlagAction(flag!.id, payload);

      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        onOpenChange(false);
        router.refresh();
      } else {
        const fieldMsg = result.fieldErrors
          ? Object.values(result.fieldErrors).flat()[0]
          : undefined;
        setError(fieldMsg ?? result.message ?? "Could not save.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New feature flag" : "Edit flag"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Keys are immutable once created. Use lowercase letters, numbers, and . _ - separators."
              : `Editing “${flag?.key}”.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {mode === "create" ? (
            <div className="space-y-1.5">
              <Label htmlFor="flag-key">Key</Label>
              <Input
                id="flag-key"
                placeholder="new-dashboard"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                autoFocus
              />
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="flag-name">Name (optional)</Label>
            <Input
              id="flag-name"
              placeholder="New dashboard"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="flag-desc">Description (optional)</Label>
            <Textarea
              id="flag-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-6">
            <div className="space-y-1.5">
              <Label htmlFor="flag-rollout">Rollout %</Label>
              <Input
                id="flag-rollout"
                type="number"
                min={0}
                max={100}
                className="w-24"
                value={rollout}
                onChange={(e) => setRollout(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`flag-enabled-${mode}`}>Enabled</Label>
              <div className="flex h-9.5 items-center">
                <Switch
                  id={`flag-enabled-${mode}`}
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
              </div>
            </div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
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
            disabled={mode === "create" && key.trim().length < 2}
            onClick={submit}
          >
            {mode === "create" ? "Create flag" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
