"use client";
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Upload, FileText, Download, Trash2, Copy, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { storageApi } from "@/lib/api/social";
import type { StorageFile } from "@/types/domain";

export interface UploadedFile {
  path: string;
  name: string;
}

const ACCEPT: Record<string, string[]> = {
  images: ["image/png", "image/jpeg", "image/webp"],
  documents: ["application/pdf", "text/plain"],
  all: ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"],
};

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Real file upload through the backend storage workflow.
 * The backend validates MIME type, size, ownership and stores the file privately.
 * The list is loaded from Supabase Storage (via `GET /storage/files`) so it
 * survives reloads and deletions actually remove the stored object.
 */
export function FileUpload({
  kind = "all",
  maxSizeMb = 10,
  title,
  excludePaths = [],
}: {
  kind?: keyof typeof ACCEPT;
  maxSizeMb?: number;
  title?: string;
  excludePaths?: string[];
}) {
  const t = useTranslations("storage");
  const queryClient = useQueryClient();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [removing, setRemoving] = React.useState<string | null>(null);
  const [links, setLinks] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);

  const accepted = ACCEPT[kind] ?? ACCEPT.all;

  const filesQuery = useQuery({
    queryKey: ["storage", "files"],
    queryFn: () => storageApi.list(),
    retry: false,
  });
  const files: StorageFile[] = (filesQuery.data ?? []).filter(
    (f) => !excludePaths.includes(f.path),
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["storage", "files"] });

  const pick = () => inputRef.current?.click();

  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!accepted.includes(file.type)) {
      setError(t("fileTypeInvalid"));
      toast.error(t("fileTypeInvalid"));
      return;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(t("fileTooLarge"));
      toast.error(t("fileTooLarge"));
      return;
    }
    setBusy(true);
    try {
      const result = await storageApi.upload(file);
      if (!result?.path) throw new Error(t("uploadFailed"));
      toast.success(t("uploaded"));
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("uploadFailed");
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const getLink = async (path: string) => {
    try {
      const res = await storageApi.signedUrl(path);
      if (!res?.url) throw new Error(t("uploadFailed"));
      setLinks((prev) => ({ ...prev, [path]: res.url }));
      toast.success(t("downloadReady"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("uploadFailed"));
    }
  };

  const remove = async (path: string) => {
    setRemoving(path);
    try {
      await storageApi.remove(path);
      setLinks((prev) => {
        const next = { ...prev };
        delete next[path];
        return next;
      });
      toast.success(t("deleted"));
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("uploadFailed"));
    } finally {
      setRemoving(null);
    }
  };

  const copyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path);
      toast.success(t("copied"));
    } catch {
      toast.error(t("uploadFailed"));
    }
  };

  return (
    <section className="space-y-4" aria-label={title ?? t("title")}>
      <div className="flex flex-col gap-3 rounded-xl border border-dashed bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold">
            <Paperclip className="size-4 text-primary" aria-hidden /> {title ?? t("title")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t("limitsNote")}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("note")}</p>
        </div>
        <div className="shrink-0">
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            accept={accepted.join(",")}
            aria-label={t("chooseFile")}
            onChange={(e) => void onFile(e.target.files?.[0])}
            data-testid="file-upload-input"
          />
          <Button type="button" onClick={pick} loading={busy} disabled={busy}>
            <Upload className="size-4" aria-hidden /> {busy ? t("uploading") : t("chooseFile")}
          </Button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {filesQuery.isPending ? (
        <ListSkeleton rows={2} />
      ) : filesQuery.isError ? (
        <ErrorState onRetry={() => void filesQuery.refetch()} />
      ) : files.length === 0 ? (
        <EmptyState title={t("noFiles")} />
      ) : (
        <ul className="space-y-2">
          {files.map((f) => (
            <li key={f.path} className="rounded-xl border bg-card p-3">
              <div className="flex flex-wrap items-center gap-2">
                <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{f.name}</span>
                  {f.size > 0 ? (
                    <span className="block text-xs text-muted-foreground">{formatSize(f.size)}</span>
                  ) : null}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={() => void getLink(f.path)}>
                  <Download className="size-4" aria-hidden /> {t("signedUrl")}
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label={t("copy")} onClick={() => void copyPath(f.path)}>
                  <Copy className="size-4" aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("delete")}
                  aria-busy={removing === f.path || undefined}
                  disabled={removing === f.path}
                  onClick={() => void remove(f.path)}
                >
                  <Trash2 className="size-4 text-destructive" aria-hidden />
                </Button>
              </div>
              <p className="mt-1.5 truncate font-mono text-xs text-muted-foreground" dir="ltr" title={f.path}>
                {t("pathLabel")}: {f.path}
              </p>
              {links[f.path] ? (
                <p className="mt-1 truncate text-xs">
                  <span className="text-muted-foreground">{t("link")}: </span>
                  <a className="text-primary underline" href={links[f.path]} target="_blank" rel="noopener noreferrer">
                    {links[f.path]}
                  </a>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
