"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type NavItem = {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string;
  /** Match only the exact path (used for index/overview links). */
  exact?: boolean;
};

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SidebarNav({
  items,
  label,
  className,
  onNavigate,
}: {
  items: NavItem[];
  label?: string;
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "";
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {label ? (
        <p className="eyebrow px-3 pb-1.5 pt-3 text-muted-foreground/70">{label}</p>
      ) : null}
      <nav className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                active
                  ? "bg-accent text-foreground [&_svg]:text-primary"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground [&_svg]:text-muted-foreground",
              )}
            >
              {Icon ? <Icon className="size-4.5 shrink-0" /> : null}
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge ? (
                <Badge variant="secondary" className="px-1.5 py-0 text-[0.625rem]">
                  {item.badge}
                </Badge>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
