"use client";
import * as React from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import * as z from "zod";
import { Send, Mail, MapPin, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card-badge";
import { Reveal } from "@/components/shared/gsap-reveal";
import { contactApi } from "@/lib/api/social";

export default function ContactPage() {
  const t = useTranslations("contact");
  const tc = useTranslations("common");
  const schema = React.useMemo(
    () =>
      z.object({
        name: z.string().trim().min(1, tc("required")).max(120, tc("required")),
        email: z.email(tc("invalidEmail")),
        subject: z.string().trim().max(200).optional(),
        message: z.string().trim().min(10, tc("required")).max(4000),
      }),
    [tc],
  );
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", subject: "", message: "" },
  });
  const [sent, setSent] = React.useState(false);

  const send = useMutation({
    mutationFn: (values: Values) =>
      contactApi.send({
        name: values.name,
        email: values.email,
        subject: values.subject?.trim() ? values.subject.trim() : undefined,
        message: values.message,
      }),
    onSuccess: () => {
      setSent(true);
      form.reset();
    },
  });

  const onSubmit = (values: Values) => {
    setSent(false);
    send.mutate(values);
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_380px] lg:px-8">
      <Reveal>
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="mt-3 text-muted-foreground">{t("sub")}</p>
          <p role="note" className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            {t("note")}
          </p>
          <Card className="mt-6">
            <CardContent className="pt-6">
              {sent ? (
                <p role="status" className="mb-4 flex items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden /> {t("sent")}
                </p>
              ) : null}
              {send.isError ? (
                <p role="alert" className="mb-4 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden /> {t("error")}
                </p>
              ) : null}
              <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-2 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="contact-name">{t("name")} *</Label>
                    <Input id="contact-name" autoComplete="name" aria-invalid={Boolean(form.formState.errors.name) || undefined} aria-describedby={form.formState.errors.name ? "contact-name-error" : undefined} {...form.register("name")} />
                    {form.formState.errors.name ? <p id="contact-name-error" role="alert" className="text-sm text-destructive">{form.formState.errors.name.message}</p> : null}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-email">{t("email")} *</Label>
                    <Input id="contact-email" type="email" autoComplete="email" dir="ltr" aria-invalid={Boolean(form.formState.errors.email) || undefined} aria-describedby={form.formState.errors.email ? "contact-email-error" : undefined} {...form.register("email")} />
                    {form.formState.errors.email ? <p id="contact-email-error" role="alert" className="text-sm text-destructive">{form.formState.errors.email.message}</p> : null}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact-subject">{t("subject")}</Label>
                  <Input id="contact-subject" placeholder={t("subjectPlaceholder")} {...form.register("subject")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact-message">{t("message")} *</Label>
                  <Textarea id="contact-message" rows={6} placeholder={t("messagePlaceholder")} aria-invalid={Boolean(form.formState.errors.message) || undefined} aria-describedby={form.formState.errors.message ? "contact-message-error" : undefined} {...form.register("message")} />
                  {form.formState.errors.message ? <p id="contact-message-error" role="alert" className="text-sm text-destructive">{form.formState.errors.message.message}</p> : null}
                </div>
                <Button type="submit" size="lg" loading={send.isPending} disabled={send.isPending}>
                  <Send className="size-4 rtl:-scale-x-100" aria-hidden /> {send.isPending ? t("sending") : t("send")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </Reveal>
      <Reveal delay={0.1} className="space-y-4">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Mail className="size-5 text-primary" aria-hidden /> hello@buildora.demo</h2>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> Cairo · Dubai · Remote</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Clock className="size-4" aria-hidden /> Sun–Thu, 9:00–18:00 (GMT+2)</p>
        </Card>
      </Reveal>
    </div>
  );
}
