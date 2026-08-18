"use client";

import {
  Building2,
  CreditCard,
  Flag,
  LayoutDashboard,
  Mail,
  ScrollText,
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

const SECTIONS: SidebarSection[] = [
  {
    items: [
      { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
      { label: "Users", href: "/admin/users", icon: Users },
      { label: "Organizations", href: "/admin/organizations", icon: Building2 },
      { label: "Subscriptions", href: "/admin/subscriptions", icon: CreditCard },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Moderation", href: "/moderation", icon: Shield },
      { label: "Contact", href: "/admin/contact", icon: Mail },
      { label: "Audit log", href: "/admin/audit", icon: ScrollText },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Feature flags", href: "/admin/flags", icon: Flag },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export function AdminSidebar({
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
      brandHref="/admin"
      brandTag="Admin"
      sections={SECTIONS}
      user={user}
      onSignOut={onSignOut}
      className={className}
    />
  );
}

export function AdminSidebarMobile({
  user,
  onSignOut,
}: {
  user?: MenuUser;
  onSignOut?: () => void;
}) {
  return (
    <AppSidebarMobile
      brandHref="/admin"
      brandTag="Admin"
      sections={SECTIONS}
      user={user}
      onSignOut={onSignOut}
    />
  );
}
