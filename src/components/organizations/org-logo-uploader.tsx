"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2, Upload } from "lucide-react";

import {
  createOrgLogoUploadUrlAction,
  removeOrgLogoAction,
  setOrgLogoAction,
} from "@/app/dashboard/organizations/actions";
import {
  ORG_LOGO_MAX_BYTES,
  ORG_LOGO_MIME_TYPES,
} from "@/lib/validations/organization";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/**
 * Organization logo uploader — direct signed upload to Supabase Storage
 * (namespaced to the org id). Degrades gracefully to a friendly "not configured"
 * error while `SUPABASE_SERVICE_ROLE_KEY` is blank; the full flow works unchanged
 * once the Storage keys are set.
 */
export function OrgLogoUploader({
  organizationId,
  name,
  image,
}: {
  organizationId: string;
  name: string;
  image: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState<string | null>(image);

  const pick = () => inputRef.current?.click();

  const onFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!(ORG_LOGO_MIME_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Use a PNG, JPEG, WEBP, or GIF image.");
      return;
    }
    if (file.size > ORG_LOGO_MAX_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);

    startTransition(async () => {
      const signed = await createOrgLogoUploadUrlAction(organizationId, {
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
        console.error("[org-logo] upload failed:", error);
        toast.error("Upload failed. Please try again.");
        setPreview(image);
        return;
      }

      const persisted = await setOrgLogoAction(organizationId, signed.path);
      if (persisted.ok) {
        toast.success(persisted.message ?? "Logo updated.");
        router.refresh();
      } else {
        toast.error(persisted.message ?? "Could not save the logo.");
        setPreview(image);
      }
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await removeOrgLogoAction(organizationId);
      if (result.ok) {
        setPreview(null);
        toast.success(result.message ?? "Logo removed.");
        router.refresh();
      } else {
        toast.error(result.message ?? "Could not remove the logo.");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative">
        <Avatar size="xl" src={preview} name={name} className="rounded-xl" />
        <button
          type="button"
          onClick={pick}
          disabled={pending}
          aria-label="Change logo"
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
            <Upload /> Upload logo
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
        accept={ORG_LOGO_MIME_TYPES.join(",")}
        className="sr-only"
        onChange={onFile}
        tabIndex={-1}
      />
    </div>
  );
}
