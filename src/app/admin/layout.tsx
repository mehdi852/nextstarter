import type { Metadata } from "next";

import { requireAdmin } from "@/lib/dal";
import { AdminShell } from "@/components/admin/admin-shell";

/**
 * Admin layout — the DAL is the authoritative gate. `requireAdmin()` re-verifies
 * the ADMIN platform role against the database (the proxy only optimistically
 * bounces signed-out visitors; non-admins reach here and get a 403 via
 * `forbidden.tsx`). A plain, serializable user DTO is handed to the client shell.
 */
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <AdminShell
      user={{ name: admin.name, email: admin.email, image: admin.image }}
    >
      {children}
    </AdminShell>
  );
}
