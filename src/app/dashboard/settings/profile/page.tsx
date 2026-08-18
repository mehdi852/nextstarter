import type { Metadata } from "next";

import { requireUser } from "@/lib/dal";
import { AvatarUploader } from "@/components/dashboard/avatar-uploader";
import { ProfileForm } from "@/components/dashboard/profile-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfileSettingsPage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Photo</CardTitle>
          <CardDescription>Your avatar appears across the app.</CardDescription>
        </CardHeader>
        <CardContent>
          <AvatarUploader
            name={user.name}
            email={user.email}
            image={user.image}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update how your name is displayed.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm defaultName={user.name ?? ""} />
        </CardContent>
      </Card>
    </div>
  );
}
