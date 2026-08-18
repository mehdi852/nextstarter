"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Pencil, Plus, Settings2, Trash2 } from "lucide-react";

import { formatDate } from "@/lib/utils";
import {
  deleteAppSettingAction,
  upsertAppSettingAction,
} from "@/app/admin/actions";
import type { AdminActionResult } from "@/lib/validations/admin";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export interface SettingView {
  id: string;
  key: string;
  valueJson: string;
  description: string | null;
  updatedAt: Date;
}

export function AppSettingsManager({ settings }: { settings: SettingView[] }) {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus /> New setting
        </Button>
      </div>

      {settings.length === 0 ? (
        <EmptyState
          icon={<Settings2 />}
          title="No app settings yet"
          description="Store key/value configuration editable at runtime — values are stored as JSON (or plain text)."
          action={
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus /> New setting
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border">
          {settings.map((setting) => (
            <SettingRow key={setting.id} setting={setting} />
          ))}
        </ul>
      )}

      <SettingFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        mode="create"
      />
    </div>
  );
}

function SettingRow({ setting }: { setting: SettingView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const remove = () => {
    startTransition(async () => {
      const result = await deleteAppSettingAction(setting.id);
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
    <li className="flex flex-wrap items-start gap-4 p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm text-foreground">
            {setting.key}
          </code>
        </div>
        {setting.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{setting.description}</p>
        ) : null}
        <pre className="mt-2 max-h-32 overflow-auto scrollbar-thin rounded-md border bg-muted/40 p-2.5 font-mono text-xs text-foreground">
          {setting.valueJson}
        </pre>
        <p className="mt-1 text-xs text-muted-foreground">
          Updated {formatDate(setting.updatedAt)}
        </p>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Manage ${setting.key}`}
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

      <SettingFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        setting={setting}
      />

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete “{setting.key}”?</DialogTitle>
            <DialogDescription>
              Any code reading this setting falls back to its default. This
              can&apos;t be undone.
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
              Delete setting
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

function SettingFormDialog({
  open,
  onOpenChange,
  mode,
  setting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  setting?: SettingView;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [key, setKey] = useState(setting?.key ?? "");
  const [value, setValue] = useState(setting?.valueJson ?? "");
  const [description, setDescription] = useState(setting?.description ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result: AdminActionResult = await upsertAppSettingAction({
        key: mode === "edit" ? setting!.key : key,
        value,
        description: description || undefined,
      });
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
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "New setting" : `Edit “${setting?.key}”`}
          </DialogTitle>
          <DialogDescription>
            Values are parsed as JSON when possible, otherwise stored as plain
            text.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="setting-key">Key</Label>
            <Input
              id="setting-key"
              placeholder="signups.enabled"
              value={mode === "edit" ? setting!.key : key}
              onChange={(e) => setKey(e.target.value)}
              disabled={mode === "edit"}
              autoFocus={mode === "create"}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="setting-value">Value</Label>
            <Textarea
              id="setting-value"
              rows={4}
              className="font-mono text-xs"
              placeholder='{ "enabled": true }'
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="setting-desc">Description (optional)</Label>
            <Input
              id="setting-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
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
            {mode === "create" ? "Create setting" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
