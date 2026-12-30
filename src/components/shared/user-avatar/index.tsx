"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { storageApi } from "@/lib/api/social";
import { cn } from "@/lib/utils";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function isStoragePath(value: string): boolean {
  return value.startsWith("users/");
}

/**
 * Resolves the stored avatar value to something an <img> can load:
 * external URLs are used as-is, private Supabase paths are exchanged for a
 * short-lived signed URL (the bucket is private and never made public).
 */
export function useAvatarUrl(avatarUrl?: unknown): string | null {
  const raw = asString(avatarUrl);
  const needsSignature = isStoragePath(raw);
  const signed = useQuery({
    queryKey: ["avatar-url", raw],
    queryFn: () => storageApi.signedUrl(raw),
    enabled: needsSignature,
    staleTime: 4 * 60_000,
    retry: false,
  });
  if (!raw) return null;
  if (isExternalUrl(raw)) return raw;
  if (needsSignature) return signed.data?.url ?? null;
  return null;
}

export function UserAvatar({
  avatarUrl,
  firstName,
  lastName,
  className,
  label,
}: {
  avatarUrl?: unknown;
  firstName?: string | null;
  lastName?: string | null;
  className?: string;
  label?: string;
}) {
  const url = useAvatarUrl(avatarUrl);
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const failed = url !== null && failedUrl === url;
  const initials = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.trim();

  return (
    <span
      className={cn(
        "relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold text-primary",
        className,
      )}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URLs change per request
        <img
          src={url}
          alt={label ?? ""}
          className="size-full object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <span aria-hidden>{initials || "?"}</span>
      )}
    </span>
  );
}
