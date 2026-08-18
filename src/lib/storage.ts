import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

/**
 * Supabase Storage helpers (server-only).
 *
 * Uses a service-role admin client so we can mint signed upload URLs and manage
 * buckets from Server Actions / route handlers. The service-role key MUST never
 * reach the browser — this module is `server-only` and reads unprefixed secrets.
 *
 * Buckets (created idempotently by `ensureStorageBuckets()`):
 *   - `avatars`     — PUBLIC. User/org profile images. Small, image/* only.
 *   - `attachments` — PRIVATE. Read via short-lived signed URLs only.
 *
 * Direct-upload flow (avoids proxying bytes through the server):
 *   1. Server: `createUploadUrl(bucket, path)` -> { path, token, signedUrl }.
 *   2. Client: `supabase.storage.from(bucket).uploadToSignedUrl(path, token, file)`
 *      (or PUT the file to `signedUrl`).
 */

export const STORAGE_BUCKETS = {
  avatars: "avatars",
  attachments: "attachments",
} as const;

export type StorageBucket =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

/** Public buckets are world-readable via a stable public URL. */
const PUBLIC_BUCKETS: ReadonlySet<StorageBucket> = new Set([
  STORAGE_BUCKETS.avatars,
]);

const IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/svg+xml",
];

const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024; // 25 MB

let adminClient: SupabaseClient | null = null;

/**
 * Memoized service-role Supabase client. Throws a clear error if the Supabase
 * env vars are not configured yet (they are pending the credential rotation).
 */
export function getStorageAdmin(): SupabaseClient {
  if (adminClient) return adminClient;

  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase Storage is not configured: set NEXT_PUBLIC_SUPABASE_URL and " +
        "SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    );
  }

  adminClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

/**
 * Create the storage buckets if they don't already exist. Safe to run
 * repeatedly (idempotent) — intended for one-time setup / the seed script.
 */
export async function ensureStorageBuckets(): Promise<void> {
  const admin = getStorageAdmin();
  const { data: existing, error } = await admin.storage.listBuckets();
  if (error) throw error;

  const names = new Set((existing ?? []).map((b) => b.name));

  if (!names.has(STORAGE_BUCKETS.avatars)) {
    const { error: e } = await admin.storage.createBucket(
      STORAGE_BUCKETS.avatars,
      {
        public: true,
        fileSizeLimit: AVATAR_MAX_BYTES,
        allowedMimeTypes: IMAGE_MIME_TYPES,
      },
    );
    if (e) throw e;
  }

  if (!names.has(STORAGE_BUCKETS.attachments)) {
    const { error: e } = await admin.storage.createBucket(
      STORAGE_BUCKETS.attachments,
      {
        public: false,
        fileSizeLimit: ATTACHMENT_MAX_BYTES,
      },
    );
    if (e) throw e;
  }
}

export interface UploadTarget {
  bucket: StorageBucket;
  path: string;
  token: string;
  signedUrl: string;
}

/**
 * Mint a short-lived signed upload URL for a client-side direct upload.
 * `upsert` allows overwriting an existing object at `path` (e.g. re-uploading
 * an avatar to a stable key).
 */
export async function createUploadUrl(
  bucket: StorageBucket,
  path: string,
  options?: { upsert?: boolean },
): Promise<UploadTarget> {
  const admin = getStorageAdmin();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(path, { upsert: options?.upsert ?? true });
  if (error) throw error;
  return { bucket, path, token: data.token, signedUrl: data.signedUrl };
}

/** Stable public URL for objects in a public bucket (e.g. avatars). */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  const admin = getStorageAdmin();
  return admin.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/**
 * Short-lived signed read URL for a PRIVATE object (e.g. attachments).
 * @param expiresIn seconds the URL stays valid (default 1 hour).
 */
export async function createSignedDownloadUrl(
  bucket: StorageBucket,
  path: string,
  expiresIn = 60 * 60,
): Promise<string> {
  const admin = getStorageAdmin();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}

/** Resolve a stored object to a usable URL based on its bucket visibility. */
export async function resolveObjectUrl(
  bucket: StorageBucket,
  path: string,
  expiresIn = 60 * 60,
): Promise<string> {
  return PUBLIC_BUCKETS.has(bucket)
    ? getPublicUrl(bucket, path)
    : createSignedDownloadUrl(bucket, path, expiresIn);
}

/** Delete one or more objects from a bucket. */
export async function deleteObjects(
  bucket: StorageBucket,
  paths: string[],
): Promise<void> {
  if (paths.length === 0) return;
  const admin = getStorageAdmin();
  const { error } = await admin.storage.from(bucket).remove(paths);
  if (error) throw error;
}

/** Build a stable per-user avatar object key. */
export function avatarObjectPath(userId: string, fileName: string): string {
  const ext = fileName.includes(".")
    ? fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase()
    : "png";
  return `${userId}/avatar.${ext}`;
}
