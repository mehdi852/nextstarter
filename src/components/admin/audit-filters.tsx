"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export interface AuditFilterValues {
  q?: string;
  action?: string;
  targetType?: string;
  from?: string;
  to?: string;
}

/** Build `/admin/audit?…` from a filter object, dropping empties + resetting page. */
export function buildAuditQuery(values: AuditFilterValues): string {
  const params = new URLSearchParams();
  if (values.q) params.set("q", values.q);
  if (values.action) params.set("action", values.action);
  if (values.targetType) params.set("targetType", values.targetType);
  if (values.from) params.set("from", values.from);
  if (values.to) params.set("to", values.to);
  const qs = params.toString();
  return qs ? `/admin/audit?${qs}` : "/admin/audit";
}

/**
 * Filter bar for the audit-log viewer. Reads its initial values from props (the
 * server page already awaited `searchParams`) and pushes a new URL on apply —
 * the server re-queries with the awaited params. No `useSearchParams`, so no
 * Suspense boundary is required.
 */
export function AuditFilters({
  actions,
  targetTypes,
  current,
}: {
  actions: string[];
  targetTypes: string[];
  current: AuditFilterValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<AuditFilterValues>(current);

  const set = (patch: Partial<AuditFilterValues>) =>
    setValues((prev) => ({ ...prev, ...patch }));

  const apply = () => router.push(buildAuditQuery(values));
  const clear = () => {
    setValues({});
    router.push("/admin/audit");
  };

  const hasFilters = Boolean(
    values.q || values.action || values.targetType || values.from || values.to,
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
        <Label htmlFor="audit-q">Search</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="audit-q"
            className="pl-9"
            placeholder="Action, target, or actor…"
            value={values.q ?? ""}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="audit-action">Action</Label>
        <Select
          id="audit-action"
          value={values.action ?? ""}
          onChange={(e) => set({ action: e.target.value || undefined })}
        >
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="audit-target">Target type</Label>
        <Select
          id="audit-target"
          value={values.targetType ?? ""}
          onChange={(e) => set({ targetType: e.target.value || undefined })}
        >
          <option value="">All types</option>
          {targetTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="audit-from">From</Label>
          <Input
            id="audit-from"
            type="date"
            value={values.from ?? ""}
            onChange={(e) => set({ from: e.target.value || undefined })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="audit-to">To</Label>
          <Input
            id="audit-to"
            type="date"
            value={values.to ?? ""}
            onChange={(e) => set({ to: e.target.value || undefined })}
          />
        </div>
      </div>

      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit">
          <Search /> Apply filters
        </Button>
        {hasFilters ? (
          <Button type="button" variant="ghost" onClick={clear}>
            <X /> Clear
          </Button>
        ) : null}
      </div>
    </form>
  );
}
