"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun, Monitor, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuLabel,
} from "@/components/ui/dropdown";

const THEME_OPTIONS = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
] as const;

export function ThemeToggle() {
  const t = useTranslations("nav");
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(() => () => {}, () => true, () => false);
  const effective = theme ?? "system";
  const icon =
    !mounted ? (
      <Sun className="size-4" aria-hidden />
    ) : effective === "dark" ? (
      <Moon className="size-4" aria-hidden />
    ) : effective === "light" ? (
      <Sun className="size-4" aria-hidden />
    ) : resolvedTheme === "dark" ? (
      <Moon className="size-4" aria-hidden />
    ) : (
      <Monitor className="size-4" aria-hidden />
    );
  const labelFor = (value: string) => (value === "light" ? t("light") : value === "dark" ? t("dark") : t("system"));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("theme")}>
          {icon}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("theme")}</DropdownMenuLabel>
        {THEME_OPTIONS.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={mounted && effective === option.value}
            onCheckedChange={(checked) => {
              if (checked) setTheme(option.value);
            }}
            onSelect={(e) => e.preventDefault()}
          >
            <option.icon className="size-4" aria-hidden />
            {labelFor(option.value)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");
  const switchTo = (next: string) => {
    if (next === locale) return;
    const base = pathname && pathname !== "/" ? pathname : `/${locale}`;
    const segments = base.split("/").filter(Boolean);
    if (segments.length === 0) segments.push(next);
    else segments[0] = next;
    document.cookie = `buildora_locale_hint=${next}; path=/; max-age=31536000; SameSite=Lax`;
    router.push(`/${segments.join("/")}${window.location.search}${window.location.hash}`);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={t("language")}>
          <Globe className="size-4" aria-hidden />
          <span>{locale === "ar" ? "العربية" : "EN"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("language")}</DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={locale === "en"}
          onCheckedChange={(checked) => {
            if (checked) switchTo("en");
          }}
        >
          English
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={locale === "ar"}
          onCheckedChange={(checked) => {
            if (checked) switchTo("ar");
          }}
        >
          العربية
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
