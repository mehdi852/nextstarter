import { redirect } from "next/navigation";

/** /dashboard/settings → the first tab. */
export default function SettingsIndexPage() {
  redirect("/dashboard/settings/profile");
}
