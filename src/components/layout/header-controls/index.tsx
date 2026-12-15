"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun, Monitor, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
} from "@/components/ui/dropdown";

export function ThemeToggle() {
  const t = useTranslations("nav");
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(() => () => {}, () => true, () => false);
  const icon = !mounted ? <Sun className="size-4" aria-hidden /> : theme === "dark" ? <Moon className="size-4" aria-hidden /> : theme === "light" ? <Sun className="size-4" aria-hidden /> : <Monitor className="size-4" aria-hidden />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("theme")}>
          {icon}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("theme")}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => setTheme("light")}><Sun className="me-2 size-4" aria-hidden />{t("light")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme("dark")}><Moon className="me-2 size-4" aria-hidden />{t("dark")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme("system")}><Monitor className="me-2 size-4" aria-hidden />{t("system")}</DropdownMenuItem>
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
    const segments = pathname.split("/").filter(Boolean);
    segments[0] = next;
    document.cookie = `buildora_locale_hint=${next}; path=/; max-age=31536000; SameSite=Lax`;
    router.push(`/${segments.join("/")}${window.location.search}`);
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
        <DropdownMenuItem onSelect={() => switchTo("en")}>English</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => switchTo("ar")}>العربية</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
