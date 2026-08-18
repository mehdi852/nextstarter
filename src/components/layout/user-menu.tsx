"use client";

import { useRouter } from "next/navigation";
import { ChevronsUpDown, CreditCard, LogOut, Settings, User } from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type MenuUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

export function UserMenu({
  user,
  onSignOut,
  variant = "full",
  align = "end",
  side = "top",
  className,
}: {
  user: MenuUser;
  onSignOut?: () => void;
  variant?: "full" | "compact";
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const router = useRouter();
  const displayName = user.name ?? user.email ?? "Account";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-2.5 rounded-lg text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          variant === "full"
            ? "w-full p-1.5 hover:bg-accent"
            : "rounded-full p-0.5 hover:bg-accent",
          className,
        )}
        aria-label="Open account menu"
      >
        <Avatar size="sm" src={user.image} name={displayName} />
        {variant === "full" ? (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {displayName}
              </span>
              {user.email ? (
                <span className="block truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              ) : null}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="min-w-56">
        <DropdownMenuLabel className="flex items-center gap-2.5 py-2 text-foreground">
          <Avatar size="sm" src={user.image} name={displayName} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{displayName}</span>
            {user.email ? (
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </span>
            ) : null}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/dashboard/settings/profile")}>
          <User />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/dashboard/settings")}>
          <Settings />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/dashboard/billing")}>
          <CreditCard />
          Billing
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => onSignOut?.()}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
