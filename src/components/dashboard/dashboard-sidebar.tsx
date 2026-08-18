"use client";

import {
  Bell,
  CreditCard,
  FileText,
  LayoutDashboard,
  Settings,
  Shield,
  Users,
} from "lucide-react";

import {
  AppSidebar,
  AppSidebarMobile,
  type SidebarSection,
} from "@/components/layout/app-sidebar";
import type { MenuUser } from "@/components/layout/user-menu";

// Phase 8 surface, extended in Phase 9 with Organizations + Posts and in Phase 15
// with the top-level Notifications inbox.
const SECTIONS: SidebarSection[] = [
  {
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
      { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
      { label: "Posts", href: "/dashboard/posts", icon: FileText },
      { label: "Organizations", href: "/dashboard/organizations", icon: Users },
      { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
      { label: "Settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
];

/**
 * Moderator-only section (Phase 12) — shown only when the server resolved
 * `canModerate` (MODERATOR/ADMIN via `can(user, "moderation.access")`). Links to
 * the dedicated `/moderation` surface.
 */
const STAFF_SECTION: SidebarSection = {
  label: "Staff",
  items: [{ label: "Moderation", href: "/moderation", icon: Shield }],
};

function sectionsFor(canModerate: boolean): SidebarSection[] {
  return canModerate ? [...SECTIONS, STAFF_SECTION] : SECTIONS;
}

export function DashboardSidebar({
  user,
  onSignOut,
  className,
  canModerate = false,
}: {
  user?: MenuUser;
  onSignOut?: () => void;
  className?: string;
  canModerate?: boolean;
}) {
  return (
    <AppSidebar
      brandHref="/dashboard"
      sections={sectionsFor(canModerate)}
      user={user}
      onSignOut={onSignOut}
      className={className}
    />
  );
}

export function DashboardSidebarMobile({
  user,
  onSignOut,
  canModerate = false,
}: {
  user?: MenuUser;
  onSignOut?: () => void;
  canModerate?: boolean;
}) {
  return (
    <AppSidebarMobile
      brandHref="/dashboard"
      sections={sectionsFor(canModerate)}
      user={user}
      onSignOut={onSignOut}
    />
  );
}
