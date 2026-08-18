"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronsUpDown,
  Plus,
  Settings2,
  UserRound,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";
import { orgRoleLabel } from "@/lib/validations/organization";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";

export type SwitcherOrg = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  role: string;
};

/**
 * Active-organization switcher for the dashboard topbar. Switching persists the
 * active org in the JWT via `useSession().update({ activeOrgId })` (the `jwt()`
 * callback resolves the matching role), then refreshes so Server Components pick
 * up the new context. "Personal account" clears the active org (`null`).
 */
export function OrgSwitcher({
  organizations,
  activeOrgId,
}: {
  organizations: SwitcherOrg[];
  activeOrgId: string | null;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [pending, startTransition] = useTransition();

  const active =
    activeOrgId != null
      ? organizations.find((o) => o.id === activeOrgId) ?? null
      : null;

  const select = (nextId: string | null) => {
    if (nextId === activeOrgId) return;
    startTransition(async () => {
      await update({ activeOrgId: nextId });
      const target = nextId
        ? organizations.find((o) => o.id === nextId)
        : null;
      toast.success(
        target ? `Switched to ${target.name}` : "Switched to your personal account",
      );
      router.refresh();
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        className={cn(
          "flex min-w-0 max-w-[15rem] items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
        )}
        aria-label="Switch organization"
      >
        {active ? (
          <Avatar size="xs" src={active.image} name={active.name} />
        ) : (
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-3.5">
            <UserRound />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">
            {active ? active.name : "Personal account"}
          </span>
          <span className="block truncate text-[0.6875rem] text-muted-foreground">
            {active ? orgRoleLabel(active.role) : "Individual"}
          </span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" side="bottom" className="min-w-64">
        <DropdownMenuItem onSelect={() => select(null)}>
          <UserRound />
          <span className="flex-1">Personal account</span>
          {active === null ? <Check className="!text-foreground" /> : null}
        </DropdownMenuItem>

        {organizations.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Organizations</DropdownMenuLabel>
            {organizations.map((org) => (
              <DropdownMenuItem key={org.id} onSelect={() => select(org.id)}>
                <Avatar size="xs" src={org.image} name={org.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{org.name}</span>
                  <span className="block truncate text-[0.6875rem] text-muted-foreground">
                    {orgRoleLabel(org.role)}
                  </span>
                </span>
                {org.id === activeOrgId ? (
                  <Check className="!text-foreground" />
                ) : null}
              </DropdownMenuItem>
            ))}
          </>
        ) : null}

        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/dashboard/organizations/new")}>
          <Plus />
          Create organization
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/dashboard/organizations")}>
          <Settings2 />
          Manage organizations
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
