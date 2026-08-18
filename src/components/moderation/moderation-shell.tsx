"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { signOut } from "@/lib/auth-client";
import {
  ModerationSidebar,
  ModerationSidebarMobile,
} from "@/components/moderation/moderation-sidebar";
import { UserMenu, type MenuUser } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";

/**
 * Client chrome for the moderation surface: a sticky full-height sidebar
 * (desktop) and a sticky topbar with the mobile nav trigger, an "exit to app"
 * link, the theme toggle, and — on mobile — the account menu.
 *
 * The Server layout gates access with `requireModerator()` (the authoritative
 * gate) and passes a plain, serializable `user` DTO. This surface is available
 * to MODERATOR and ADMIN alike; admins reach it from the admin panel's
 * Moderation link and from the dashboard nav.
 */
export function ModerationShell({
  user,
  children,
}: {
  user: MenuUser;
  children: React.ReactNode;
}) {
  const handleSignOut = () => {
    void signOut({ callbackUrl: "/" });
  };

  return (
    <div className="flex min-h-svh w-full">
      <ModerationSidebar
        user={user}
        onSignOut={handleSignOut}
        className="sticky top-0 hidden h-svh lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <ModerationSidebarMobile user={user} onSignOut={handleSignOut} />

          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link href="/dashboard">
              <ArrowLeft /> Back to app
            </Link>
          </Button>

          <div className="min-w-0 flex-1" />

          <ThemeToggle />
          <div className="lg:hidden">
            <UserMenu
              user={user}
              onSignOut={handleSignOut}
              variant="compact"
              side="bottom"
              align="end"
            />
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
