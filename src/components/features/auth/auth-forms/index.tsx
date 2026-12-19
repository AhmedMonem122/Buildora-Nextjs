"use client";
import * as React from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations, useLocale } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, Lock, User, CheckCircle2, AlertCircle, Loader2, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput, Field } from "@/components/ui/password-field";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { loginSchema, registerSchema, forgotSchema, resetSchema, emailSchema, type LoginInput, type RegisterInput } from "@/lib/validations/schemas";
import { authApi } from "@/lib/api/auth";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api/errors";

function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md px-4 py-12 sm:py-20">
      <Card className="w-full shadow-lg">
        <CardHeader className="text-center items-center">
          <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <CardTitle className="text-2xl">{title}</CardTitle>
          {sub ? <CardDescription>{sub}</CardDescription> : null}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}

function fieldErrorFromApi(error: unknown): Record<string, string> {
  if (error instanceof ApiError) {
    const map: Record<string, string> = {};
    error.fieldErrors.forEach((f) => {
      const first = f.constraints ? Object.values(f.constraints)[0] : undefined;
      if (first) map[f.property] = first;
    });
    return map;
  }
  return {};
}

export function LoginForm() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const locale = useLocale();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema((k) => tc(k as never))), mode: "onBlur" });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      toast.success(t("loginSuccess"));
      // Role-based redirect is handled by AuthProvider after /users/me resolves.
    } catch (e) {
      const msg = e instanceof ApiError && e.status === 403 ? t("suspended") : e instanceof ApiError && e.status === 401 ? t("invalidCredentials") : e instanceof Error ? e.message : t("invalidCredentials");
      setServerError(msg);
    }
  };

  return (
    <AuthShell title={t("loginTitle")} sub={t("loginSub")}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError ? (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {serverError}
          </p>
        ) : null}
        <Field id="email" label={tc("email")} error={form.formState.errors.email?.message}>
          <div className="relative">
            <Mail className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" className="ps-9" aria-invalid={Boolean(form.formState.errors.email) || undefined} aria-describedby={form.formState.errors.email ? "email-error" : undefined} {...form.register("email")} />
          </div>
        </Field>
        <PasswordInput id="password" label={tc("password")} error={form.formState.errors.password?.message} autoComplete="current-password" placeholder="••••••••••••" {...form.register("password")} />
        <div className="flex justify-end">
          <Link href={`/${locale}/forgot-password`} className="text-sm text-primary hover:underline">{t("forgot")}</Link>
        </div>
        <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting} disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? tc("loading") : t("login")}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link href={`/${locale}/register`} className="font-medium text-primary hover:underline">{t("register")}</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterForm() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<RegisterInput>({ resolver: zodResolver(registerSchema((k) => tc(k as never))), mode: "onBlur" });

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    try {
      await authApi.register(values);
      toast.success(t("registerSuccess"));
      router.push(`/${locale}/verify-email?email=${encodeURIComponent(values.email)}`);
    } catch (e) {
      const apiMap = fieldErrorFromApi(e);
      Object.entries(apiMap).forEach(([k, v]) => form.setError(k as never, { message: v }));
      setServerError(e instanceof Error ? e.message : "Registration failed.");
    }
  };

  return (
    <AuthShell title={t("registerTitle")} sub={t("registerSub")}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError ? (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {serverError}
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="firstName" label={t("firstName")} error={form.formState.errors.firstName?.message}>
            <div className="relative">
              <User className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="firstName" autoComplete="given-name" className="ps-9" aria-invalid={Boolean(form.formState.errors.firstName) || undefined} {...form.register("firstName")} />
            </div>
          </Field>
          <Field id="lastName" label={t("lastName")} error={form.formState.errors.lastName?.message}>
            <Input id="lastName" autoComplete="family-name" aria-invalid={Boolean(form.formState.errors.lastName) || undefined} {...form.register("lastName")} />
          </Field>
        </div>
        <Field id="email" label={tc("email")} error={form.formState.errors.email?.message}>
          <div className="relative">
            <Mail className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" className="ps-9" aria-invalid={Boolean(form.formState.errors.email) || undefined} {...form.register("email")} />
          </div>
        </Field>
        <PasswordInput id="password" label={tc("password")} error={form.formState.errors.password?.message} autoComplete="new-password" placeholder="••••••••••••" {...form.register("password")} />
        <p className="text-xs text-muted-foreground">{t("passwordPolicy")}</p>
        <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting} disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? tc("loading") : t("register")}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t("haveAccount")}{" "}
          <Link href={`/${locale}/login`} className="font-medium text-primary hover:underline">{t("login")}</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const [done, setDone] = useState(false);
  const form = useForm<{ email: string }>({ resolver: zodResolver(forgotSchema((k) => tc(k as never))), mode: "onBlur" });
  const onSubmit = async (values: { email: string }) => {
    try {
      await authApi.forgotPassword(values.email);
    } catch {
      // Backend always returns the same accepted message; never disclose account state.
    }
    setDone(true);
  };
  return (
    <AuthShell title={t("forgotTitle")} sub={t("forgotSub")}>
      {done ? (
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="size-10 text-emerald-600" aria-hidden />
          <p className="text-sm">{t("forgotSent")}</p>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field id="email" label={tc("email")} error={form.formState.errors.email?.message}>
            <div className="relative">
              <Mail className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="email" type="email" autoComplete="email" className="ps-9" {...form.register("email")} />
            </div>
          </Field>
          <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting} disabled={form.formState.isSubmitting}>
            <Send className="size-4" aria-hidden /> {form.formState.isSubmitting ? tc("loading") : t("sendReset")}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const locale = useLocale();
  const params = useSearchParams();
  const tokenFromUrl = params.get("token") ?? "";
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  type Values = { email: string; token: string; newPassword: string; confirm: string };
  const form = useForm<Values>({ resolver: zodResolver(resetSchema((k) => tc(k as never))), defaultValues: { email: "", token: tokenFromUrl, newPassword: "", confirm: "" } });
  const onSubmit = async (values: Values) => {
    setServerError(null);
    try {
      await authApi.resetPassword(values.email, values.token, values.newPassword);
      setDone(true);
      toast.success(t("resetSuccess"));
    } catch (e) {
      setServerError(e instanceof Error ? e.message : t("verifyFailed"));
    }
  };
  return (
    <AuthShell title={t("resetTitle")} sub={t("passwordPolicy")}>
      {done ? (
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="size-10 text-emerald-600" aria-hidden />
          <p className="text-sm">{t("resetSuccess")}</p>
          <Button asChild><Link href={`/${locale}/login`}>{t("login")}</Link></Button>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          {serverError ? <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{serverError}</p> : null}
          <Field id="email" label={tc("email")} error={form.formState.errors.email?.message}>
            <div className="relative">
              <Mail className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" className="ps-9" aria-invalid={Boolean(form.formState.errors.email) || undefined} {...form.register("email")} />
            </div>
          </Field>
          <input type="hidden" {...form.register("token")} />
          <PasswordInput id="newPassword" label={t("newPassword")} error={form.formState.errors.newPassword?.message} autoComplete="new-password" {...form.register("newPassword")} />
          <PasswordInput id="confirm" label={t("confirmPassword")} error={form.formState.errors.confirm?.message} autoComplete="new-password" {...form.register("confirm")} />
          <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? tc("loading") : t("resetSubmit")}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmailClient() {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const locale = useLocale();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const pendingEmail = params.get("email") ?? "";
  const [state, setState] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [busy, setBusy] = useState(false);
  const [resendEmail, setResendEmail] = useState(pendingEmail);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  // Auto-run once when token present.
  React.useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      setState("loading");
      try {
        await authApi.verifyEmail(token);
        if (!cancelled) {
          setState("ok");
          toast.success(t("verifySuccess"));
        }
      } catch {
        if (!cancelled) setState("err");
      }
    })();
    return () => { cancelled = true; };
  }, [token, t]);

  const resend = async () => {
    setResendError(null);
    if (!resendEmail.trim()) {
      setResendError(t("required"));
      return;
    }
    try {
      emailSchema.parse(resendEmail);
    } catch {
      setResendError(t("invalidEmail"));
      return;
    }
    setBusy(true);
    try {
      await authApi.resendVerification(resendEmail);
      setResendError(null);
      setResent(true);
      toast.success(t("resendSent"));
    } catch (e) {
      setResendError(e instanceof Error ? e.message : t("verifyFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t("verifyTitle")} sub={t("verifySub")}>
      <div className="flex flex-col items-center gap-4 py-4 text-center" aria-live="polite">
        {state === "idle" && !token ? (
          <>
            <Send className="size-10 text-primary" aria-hidden />
            <p className="text-sm">{t("verifyPrompt")}</p>
            {pendingEmail ? <p className="text-sm font-medium" dir="ltr">{pendingEmail}</p> : null}
            {resent ? <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{t("resendSent")}</p> : null}
            {resendError ? <p role="alert" className="text-sm text-destructive">{resendError}</p> : null}
            <div className="w-full text-start">
              <Field id="resend-email" label={tc("email")} error={resendError || undefined}>
                <Input id="resend-email" type="email" autoComplete="email" dir="ltr" placeholder="you@example.com" value={resendEmail} onChange={(e) => setResendEmail(e.target.value)} />
              </Field>
            </div>
            <Button type="button" variant="outline" loading={busy} disabled={busy || !resendEmail.trim()} onClick={() => void resend()}>
              <Mail className="size-4" aria-hidden /> {t("resend")}
            </Button>
            <Button asChild variant="ghost"><Link href={`/${locale}/login`}>{t("login")}</Link></Button>
          </>
        ) : state === "loading" || (state === "idle" && token) ? (
          <>
            <Loader2 className="size-10 animate-spin text-primary" aria-hidden />
            <p className="text-sm text-muted-foreground">{tc("loading")}</p>
          </>
        ) : state === "ok" ? (
          <>
            <CheckCircle2 className="size-10 text-emerald-600" aria-hidden />
            <p className="text-sm">{t("verifySuccess")}</p>
            <Button asChild><Link href={`/${locale}/login`}>{t("login")}</Link></Button>
          </>
        ) : state === "err" ? (
          <>
            <AlertCircle className="size-10 text-destructive" aria-hidden />
            <p role="alert" className="text-sm">{t("verifyFailed")}</p>
            {resendError ? <p role="alert" className="text-sm text-destructive">{resendError}</p> : null}
            <Field id="resend-email" label={tc("email")} error={resendError || undefined}>
              <Input id="resend-email" type="email" autoComplete="email" placeholder="you@example.com" value={resendEmail} onChange={(e) => setResendEmail(e.target.value)} />
            </Field>
            <Button type="button" variant="outline" loading={busy} disabled={busy || !resendEmail.trim()} onClick={() => void resend()}>
              <Lock className="size-4" aria-hidden /> {t("resend")}
            </Button>
            <Button asChild variant="ghost"><Link href={`/${locale}/login`}>{t("login")}</Link></Button>
          </>
        ) : (
          <p role="alert" className="text-sm">{t("verifyFailed")}</p>
        )}
      </div>
    </AuthShell>
  );
}
