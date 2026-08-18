"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { signOut } from "@/lib/auth-client";
import { AdminSidebar, AdminSidebarMobile } from "@/components/admin/admin-sidebar";
import { UserMenu, type MenuUser } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";

/**
 * Client chrome for the admin panel: a sticky full-height sidebar (desktop) and
 * a sticky topbar with the mobile nav trigger, an "exit to app" link, the theme
 * toggle, and — on mobile — the account menu.
 *
 * The Server layout gates access with `requireAdmin()` (the authoritative gate)
 * and passes a plain, serializable `user` DTO. Sign-out uses the client
 * `signOut` so the redirect happens in the browser.
 */
export function AdminShell({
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
      <AdminSidebar
        user={user}
        onSignOut={handleSignOut}
        className="sticky top-0 hidden h-svh lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <AdminSidebarMobile user={user} onSignOut={handleSignOut} />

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
