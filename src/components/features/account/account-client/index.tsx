"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, ShieldAlert, LogOut, Trash2, KeyRound, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { PasswordInput, Field } from "@/components/ui/password-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { usersApi } from "@/lib/api/auth";
import { useAuth } from "@/providers/auth-provider";
import { changePasswordSchema } from "@/lib/validations/schemas";
import { FormSkeleton, ErrorState, StatusBadge } from "@/components/shared/states";
import { formatDate, intlLocale } from "@/lib/utils";
import { reviewsApi, storageApi } from "@/lib/api/social";
import { FileUpload } from "@/components/shared/file-upload";
import { UserAvatar } from "@/components/shared/user-avatar";
import * as z from "zod";

const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];
const AVATAR_MAX_MB = 5;

export function AccountClient() {
  const t = useTranslations("account");
  const tc = useTranslations("common");
  const ta = useTranslations("auth");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { logout, logoutAll, refetchUser } = useAuth();
  const tsocial = useTranslations("social");
  const [confirmDeactivate, setConfirmDeactivate] = React.useState(false);
  const [deactivatePassword, setDeactivatePassword] = React.useState("");
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [avatarRemoved, setAvatarRemoved] = React.useState(false);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const avatarPreviewRef = React.useRef<string | null>(null);

  const me = useQuery({ queryKey: ["me"], queryFn: () => usersApi.me() });
  const reviews = useQuery({ queryKey: ["reviews", "mine"], queryFn: () => reviewsApi.mine(), retry: false });

  const existingAvatar =
    typeof me.data?.user?.avatarUrl === "string" ? me.data.user.avatarUrl : "";

  const setPreviewFile = (file: File | null) => {
    if (avatarPreviewRef.current) URL.revokeObjectURL(avatarPreviewRef.current);
    const url = file ? URL.createObjectURL(file) : null;
    avatarPreviewRef.current = url;
    setAvatarPreview(url);
    setAvatarFile(file);
  };
  React.useEffect(
    () => () => {
      if (avatarPreviewRef.current) URL.revokeObjectURL(avatarPreviewRef.current);
    },
    [],
  );

  const profileForm = useForm<{ firstName: string; lastName: string; phone: string }>({
    defaultValues: { firstName: "", lastName: "", phone: "" },
  });
  React.useEffect(() => {
    if (me.data?.user) {
      profileForm.reset({
        firstName: me.data.user.firstName,
        lastName: me.data.user.lastName,
        phone: typeof me.data.user.phone === "string" ? me.data.user.phone : "",
      });
    }
  }, [me.data, profileForm]);

  const onAvatarFile = (file: File | undefined) => {
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      toast.error(t("avatarTypeInvalid"));
      return;
    }
    if (file.size > AVATAR_MAX_MB * 1024 * 1024) {
      toast.error(t("avatarTooLarge"));
      return;
    }
    setPreviewFile(file);
    setAvatarRemoved(false);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  };

  const saveProfile = useMutation({
    mutationFn: async (v: { firstName: string; lastName: string; phone: string }) => {
      // The avatar file is uploaded first; the profile update stores its storage path.
      // If the update fails, the freshly uploaded object is removed again so no
      // orphaned file is left behind in Supabase Storage.
      let nextAvatar: string | null = avatarRemoved ? null : existingAvatar || null;
      let uploadedPath: string | null = null;
      if (avatarFile) {
        const uploaded = await storageApi.upload(avatarFile);
        uploadedPath = uploaded.path;
        nextAvatar = uploaded.path;
      }
      try {
        return await usersApi.update({
          firstName: v.firstName,
          lastName: v.lastName,
          phone: v.phone || null,
          avatarUrl: nextAvatar,
        });
      } catch (error) {
        if (uploadedPath) {
          try {
            await storageApi.remove(uploadedPath);
          } catch {
            // best-effort cleanup; the original error is more important
          }
        }
        throw error;
      }
    },
    onSuccess: () => {
      toast.success(t("profileSaved"));
      setPreviewFile(null);
      setAvatarRemoved(false);
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      void queryClient.invalidateQueries({ queryKey: ["avatar-url"] });
      void queryClient.invalidateQueries({ queryKey: ["storage", "files"] });
      refetchUser();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("saveFailed")),
  });

  type PwValues = { currentPassword: string; newPassword: string };
  const pwForm = useForm<PwValues>({ resolver: zodResolver(changePasswordSchema((k) => tc(k as never))) });
  const changePw = useMutation({
    mutationFn: (v: PwValues) => usersApi.changePassword(v.currentPassword, v.newPassword),
    onSuccess: () => {
      toast.success(t("passwordChanged"));
      pwForm.reset();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  const deactivateSchema = z.object({ currentPassword: z.string().min(1, tc("required")) });

  const deactivate = useMutation({
    mutationFn: (currentPassword: string) => usersApi.deactivate(currentPassword),
    onSuccess: async () => {
      toast.success(t("deactivated"));
      setConfirmDeactivate(false);
      setDeactivatePassword("");
      await logout();
      router.push(`/${locale}/login`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  const requestDeactivate = async () => {
    try {
      deactivateSchema.parse({ currentPassword: deactivatePassword });
      await deactivate.mutateAsync(deactivatePassword);
    } catch (e) {
      if (e instanceof z.ZodError) {
        toast.error(e.issues[0]?.message ?? tc("required"));
      }
    }
  };

  if (me.isPending)
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <FormSkeleton />
      </div>
    );
  if (me.isError)
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorState onRetry={() => void me.refetch()} />
      </div>
    );

  const user = me.data?.user;
  const displayedAvatar = avatarPreview ?? (avatarRemoved ? "" : existingAvatar);
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <UserAvatar
              avatarUrl={displayedAvatar}
              firstName={user.firstName}
              lastName={user.lastName}
              className="size-12"
              label={t("avatar")}
            />
            <div>
              <CardTitle className="text-xl">{user.firstName} {user.lastName}</CardTitle>
              <CardDescription>{user.email} · {formatDate(user.createdAt, intl)}</CardDescription>
            </div>
            <div className="ms-auto flex items-center gap-2">
              <StatusBadge status={user.status} />
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">
                {user.emailVerifiedAt ? <ShieldCheck className="size-3.5 text-emerald-600" aria-hidden /> : <ShieldAlert className="size-3.5 text-amber-600" aria-hidden />}
                {user.emailVerifiedAt ? t("verified") : t("unverified")}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={profileForm.handleSubmit((v) => saveProfile.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field id="firstName" label={ta("firstName")} error={profileForm.formState.errors.firstName?.message}>
              <Input id="firstName" autoComplete="given-name" {...profileForm.register("firstName")} />
            </Field>
            <Field id="lastName" label={ta("lastName")} error={profileForm.formState.errors.lastName?.message}>
              <Input id="lastName" autoComplete="family-name" {...profileForm.register("lastName")} />
            </Field>
            <Field id="phone" label={t("phone")}>
              <Controller
                control={profileForm.control}
                name="phone"
                render={({ field }) => <PhoneInput id="phone" autoComplete="tel" {...field} />}
              />
            </Field>
            <div className="flex flex-col gap-4 rounded-xl border bg-muted/30 p-4 sm:col-span-2 sm:flex-row sm:items-center">
              <UserAvatar
                avatarUrl={displayedAvatar}
                firstName={user.firstName}
                lastName={user.lastName}
                className="size-20 text-2xl"
                label={t("avatar")}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-medium">{t("avatar")}</p>
                <p className="text-xs text-muted-foreground">{t("avatarHint")}</p>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={avatarInputRef}
                    id="avatar"
                    type="file"
                    accept={AVATAR_TYPES.join(",")}
                    className="sr-only"
                    aria-label={t("uploadPhoto")}
                    onChange={(e) => onAvatarFile(e.target.files?.[0])}
                    data-testid="avatar-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={saveProfile.isPending}
                  >
                    <Camera className="size-4" aria-hidden /> {avatarPreview ? t("changePhoto") : t("uploadPhoto")}
                  </Button>
                  {avatarPreview || (!avatarRemoved && existingAvatar) ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPreviewFile(null);
                        setAvatarRemoved(true);
                      }}
                      disabled={saveProfile.isPending}
                    >
                      <Trash2 className="size-4 text-destructive" aria-hidden /> {t("removePhoto")}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" loading={saveProfile.isPending} disabled={saveProfile.isPending}>{saveProfile.isPending ? tc("saving") : t("saveProfile")}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><KeyRound className="size-5" aria-hidden /> {t("security")}</CardTitle>
          <CardDescription>{ta("passwordPolicy")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={pwForm.handleSubmit((v) => changePw.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
            <PasswordInput id="currentPassword" label={t("currentPassword")} error={pwForm.formState.errors.currentPassword?.message} autoComplete="current-password" {...pwForm.register("currentPassword")} />
            <PasswordInput id="newPassword" label={ta("newPassword")} error={pwForm.formState.errors.newPassword?.message} autoComplete="new-password" {...pwForm.register("newPassword")} />
            <div className="sm:col-span-2">
              <Button type="submit" variant="secondary" loading={changePw.isPending} disabled={changePw.isPending}>{changePw.isPending ? tc("loading") : t("changePassword")}</Button>
            </div>
          </form>
          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={async () => { await logout(); toast.success(ta("logoutSuccess")); router.push(`/${locale}/login`); }}>
              <LogOut className="size-4" aria-hidden /> {tc("logout")}
            </Button>
            <Button type="button" variant="outline" loading={false} onClick={async () => { await logoutAll(); toast.success(ta("logoutAllSuccess")); router.push(`/${locale}/login`); }}>
              <LogOut className="size-4" aria-hidden /> {tc("logoutAll")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tsocial("yourReviews")}</CardTitle>
        </CardHeader>
        <CardContent>
          {reviews.isPending ? <FormSkeleton /> : reviews.isError || !reviews.data?.length ? (
            <p className="text-sm text-muted-foreground">{tsocial("noReviews")}</p>
          ) : (
            <ul className="space-y-3">
              {reviews.data.map((r) => (
                <li key={r.id} className="rounded-lg border p-3">
                  <p className="text-sm font-medium">{"★".repeat(r.rating)}{"☆".repeat(Math.max(0, 5 - r.rating))} <span className="sr-only">{r.rating}/5</span></p>
                  {r.comment ? <p className="mt-1 text-sm text-muted-foreground">{r.comment}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("files")}</CardTitle>
          <CardDescription>{t("filesSub")}</CardDescription>
        </CardHeader>
        <CardContent>
          <FileUpload kind="all" maxSizeMb={10} excludePaths={existingAvatar ? [existingAvatar] : []} />
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">{t("danger")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="destructive" onClick={() => setConfirmDeactivate(true)}>
            <Trash2 className="size-4" aria-hidden /> {t("deactivate")}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={confirmDeactivate} onOpenChange={setConfirmDeactivate}>
        <DialogContent closeLabel={tc("close")}>
          <DialogHeader>
            <DialogTitle>{t("deactivate")}</DialogTitle>
            <DialogDescription>{t("deactivateConfirm")}</DialogDescription>
          </DialogHeader>
          <Field id="deactivate-password" label={t("currentPassword")}>
            <PasswordInput
              id="deactivate-password"
              value={deactivatePassword}
              onChange={(e) => setDeactivatePassword(e.target.value)}
              autoComplete="current-password"
              disabled={deactivate.isPending}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button variant="outline" onClick={() => { setDeactivatePassword(""); }}>{tc("cancel")}</Button></DialogClose>
            <Button variant="destructive" loading={deactivate.isPending} disabled={deactivate.isPending || !deactivatePassword.trim()} onClick={requestDeactivate}>
              {t("deactivate")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
