"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2, Upload } from "lucide-react";

import {
  createAvatarUploadUrlAction,
  removeAvatarAction,
  setAvatarAction,
} from "@/app/dashboard/actions";
import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES } from "@/lib/validations/account";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Avatar uploader — direct signed upload to Supabase Storage.
 *
 * 1. Ask a Server Action for a signed upload URL (namespaced to the user id).
 * 2. PUT the bytes straight to Storage (never through the Next server).
 * 3. Persist the resulting public URL on the user via a second Server Action.
 *
 * NOTE: `SUPABASE_SERVICE_ROLE_KEY` is blank in this environment, so step 1
 * returns a friendly "not configured" error and the UI degrades gracefully. The
 * full flow works unchanged once the Storage keys are set.
 */
export function AvatarUploader({
  name,
  email,
  image,
}: {
  name: string | null;
  email: string;
  image: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState<string | null>(image);

  const displayName = name ?? email;
  const pick = () => inputRef.current?.click();

  const onFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;

    if (!(AVATAR_MIME_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Use a PNG, JPEG, WEBP, or GIF image.");
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);

    startTransition(async () => {
      const signed = await createAvatarUploadUrlAction({
        filename: file.name,
        contentType: file.type,
        size: file.size,
      });
      if (!signed.ok) {
        toast.error(signed.error);
        setPreview(image);
        return;
      }

      try {
        const uploaded = await fetch(signed.signedUrl, {
          method: "PUT",
          headers: { "content-type": file.type, "x-upsert": "true" },
          body: file,
        });
        if (!uploaded.ok) throw new Error(`Upload failed (${uploaded.status})`);
      } catch (error) {
        console.error("[avatar] upload failed:", error);
        toast.error("Upload failed. Please try again.");
        setPreview(image);
        return;
      }

      const persisted = await setAvatarAction(signed.path);
      if (persisted.ok) {
        toast.success(persisted.message ?? "Avatar updated.");
        router.refresh();
      } else {
        toast.error(persisted.message ?? "Could not save your avatar.");
        setPreview(image);
      }
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await removeAvatarAction();
      if (result.ok) {
        setPreview(null);
        toast.success(result.message ?? "Avatar removed.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not remove your avatar.");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative">
        <Avatar size="xl" src={preview} name={displayName} />
        <button
          type="button"
          onClick={pick}
          disabled={pending}
          aria-label="Change avatar"
          className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
        >
          <Camera className="size-3.5" />
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={pick}
            loading={pending}
          >
            <Upload /> Upload image
          </Button>
          {preview ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={remove}
              disabled={pending}
            >
              <Trash2 /> Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          PNG, JPEG, WEBP, or GIF. Up to 5&nbsp;MB.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_MIME_TYPES.join(",")}
        className="sr-only"
        onChange={onFile}
        tabIndex={-1}
      />
    </div>
  );
}
