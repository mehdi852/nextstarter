"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/layout/logo";
import { SidebarNav, type NavItem } from "@/components/layout/sidebar-nav";
import { UserMenu, type MenuUser } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export type SidebarSection = { label?: string; items: NavItem[] };

export type AppSidebarProps = {
  brandHref: string;
  sections: SidebarSection[];
  user?: MenuUser;
  onSignOut?: () => void;
  /** Small pill next to the brand, e.g. "Admin". */
  brandTag?: string;
};

function AppSidebarBody({
  brandHref,
  sections,
  user,
  onSignOut,
  brandTag,
  onNavigate,
}: AppSidebarProps & { onNavigate?: () => void }) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center gap-2 px-4">
        <Link
          href={brandHref}
          onClick={onNavigate}
          className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Logo />
        </Link>
        {brandTag ? (
          <span className="eyebrow rounded-full border border-border px-2 py-1 text-muted-foreground">
            {brandTag}
          </span>
        ) : null}
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 py-2">
        {sections.map((section, index) => (
          <SidebarNav
            key={section.label ?? index}
            items={section.items}
            label={section.label}
            onNavigate={onNavigate}
            className={index > 0 ? "mt-3" : undefined}
          />
        ))}
      </div>
      {user ? (
        <div className="shrink-0 border-t p-2">
          <UserMenu
            user={user}
            onSignOut={onSignOut}
            variant="full"
            side="top"
            align="start"
          />
        </div>
      ) : null}
    </>
  );
}

/** Desktop sidebar column. Place inside a full-height flex layout. */
export function AppSidebar({
  className,
  ...props
}: AppSidebarProps & { className?: string }) {
  return (
    <aside
      className={cn(
        "flex h-full w-64 shrink-0 flex-col border-r bg-card",
        className,
      )}
    >
      <AppSidebarBody {...props} />
    </aside>
  );
}

/** Mobile trigger + slide-in sheet holding the same navigation. */
export function AppSidebarMobile({
  className,
  ...props
}: AppSidebarProps & { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={cn("lg:hidden", className)}
          aria-label="Open navigation"
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 gap-0 p-0">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <div className="flex h-full flex-col">
          <AppSidebarBody {...props} onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
