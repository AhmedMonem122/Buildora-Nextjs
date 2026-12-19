"use client";
import * as React from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Send, Mail, MapPin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card-badge";
import { Reveal } from "@/components/shared/gsap-reveal";

export default function ContactPage() {
  const t = useTranslations("contact");
  const tc = useTranslations("common");
  const schema = z.object({
    name: z.string().min(1, tc("required")),
    email: z.email(tc("invalidEmail")),
    message: z.string().min(10, tc("required")),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const [sent, setSent] = React.useState(false);

  const onSubmit = (values: Values) => {
    void values;
    setSent(true);
    toast.success(t("sent"));
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_380px] lg:px-8">
      <Reveal>
      <div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("sub")}</p>
        <p role="note" className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {t("note")}
        </p>
        <Card className="mt-6">
          <CardContent className="pt-6">
            {sent ? (
              <p role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">{t("sent")}</p>
            ) : null}
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-2 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="contact-name">{t("name")} *</Label>
                  <Input id="contact-name" autoComplete="name" aria-invalid={Boolean(form.formState.errors.name) || undefined} {...form.register("name")} />
                  {form.formState.errors.name ? <p role="alert" className="text-sm text-destructive">{form.formState.errors.name.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact-email">{tc("email")} *</Label>
                  <Input id="contact-email" type="email" autoComplete="email" dir="ltr" aria-invalid={Boolean(form.formState.errors.email) || undefined} {...form.register("email")} />
                  {form.formState.errors.email ? <p role="alert" className="text-sm text-destructive">{form.formState.errors.email.message}</p> : null}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-message">{t("message")} *</Label>
                <Textarea id="contact-message" rows={6} aria-invalid={Boolean(form.formState.errors.message) || undefined} {...form.register("message")} />
                {form.formState.errors.message ? <p role="alert" className="text-sm text-destructive">{form.formState.errors.message.message}</p> : null}
              </div>
              <Button type="submit" size="lg" loading={form.formState.isSubmitting} disabled={form.formState.isSubmitting}>
                <Send className="size-4" aria-hidden /> {t("send")}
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
