"use client";
import * as React from "react";
import { AsYouType, isValidPhoneNumber, parsePhoneNumber, type CountryCode } from "libphonenumber-js";
import { cn } from "@/lib/utils";
import { Input } from "./input";

type PhoneInputOwnProps = {
  value?: string;
  onChange?: (value: string) => void;
  defaultCountry?: CountryCode;
  error?: string;
};

type PhoneInputProps = PhoneInputOwnProps & Omit<React.ComponentProps<typeof Input>, "onChange" | "value" | "defaultValue">;

export function PhoneInput({
  value,
  onChange,
  defaultCountry = "US" as CountryCode,
  className,
  error,
  ...props
}: PhoneInputProps) {
  const [raw, setRaw] = React.useState(value ?? "");
  const country = React.useMemo(() => defaultCountry, [defaultCountry]);

  const handleChange = React.useCallback(
    (next: string) => {
      setRaw(next);
      try {
        const formatted = new AsYouType(country).input(next);
        onChange?.(formatted);
      } catch {
        onChange?.(next);
      }
    },
    [country, onChange],
  );

  const isValid = React.useMemo(() => {
    if (!raw.trim()) return true;
    try {
      return isValidPhoneNumber(raw, country);
    } catch {
      return false;
    }
  }, [raw, country]);

  return (
    <Input
      type="tel"
      autoComplete="tel"
      dir="ltr"
      inputMode="tel"
      value={raw}
      onChange={(e) => handleChange(e.target.value)}
      className={cn(className, error && "border-destructive")}
      aria-invalid={error ? "true" : undefined}
      {...props}
    />
  );
}

export function usePhoneValidation(value: string | undefined, defaultCountry: CountryCode = "US") {
  return React.useMemo(() => {
    if (!value || !value.trim()) return { valid: true, formatted: null };
    try {
      const parsed = parsePhoneNumber(value, defaultCountry);
      return { valid: parsed?.isValid() ?? false, formatted: parsed?.formatInternational() ?? null };
    } catch {
      return { valid: false, formatted: null };
    }
  }, [value, defaultCountry]);
}
