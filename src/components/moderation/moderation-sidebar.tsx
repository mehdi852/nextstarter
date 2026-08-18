"use client";

import { Flag, ListChecks } from "lucide-react";

import {
  AppSidebar,
  AppSidebarMobile,
  type SidebarSection,
} from "@/components/layout/app-sidebar";
import type { MenuUser } from "@/components/layout/user-menu";

const SECTIONS: SidebarSection[] = [
  {
    items: [
      { label: "Open reports", href: "/moderation", icon: Flag, exact: true },
      { label: "All reports", href: "/moderation?status=all", icon: ListChecks },
    ],
  },
];

export function ModerationSidebar({
  user,
  onSignOut,
  className,
}: {
  user?: MenuUser;
  onSignOut?: () => void;
  className?: string;
}) {
  return (
    <AppSidebar
      brandHref="/moderation"
      brandTag="Moderation"
      sections={SECTIONS}
      user={user}
      onSignOut={onSignOut}
      className={className}
    />
  );
}

export function ModerationSidebarMobile({
  user,
  onSignOut,
}: {
  user?: MenuUser;
  onSignOut?: () => void;
}) {
  return (
    <AppSidebarMobile
      brandHref="/moderation"
      brandTag="Moderation"
      sections={SECTIONS}
      user={user}
      onSignOut={onSignOut}
    />
  );
}
