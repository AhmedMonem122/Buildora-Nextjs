"use client";
import * as React from "react";
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { cn } from "@/lib/utils";
import { Input } from "./input";

type PhoneInputOwnProps = {
  value?: string;
  onChange?: (value: string) => void;
  defaultCountry?: CountryCode;
  error?: string;
  /** Accessible label for the country selector. */
  countryLabel?: string;
};

type PhoneInputProps = PhoneInputOwnProps &
  Omit<React.ComponentProps<typeof Input>, "onChange" | "value" | "defaultValue">;

const COUNTRIES = getCountries();

let regionNames: Intl.DisplayNames | null = null;
function countryName(code: CountryCode): string {
  try {
    regionNames ??= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Turn a country code into its flag emoji (regional indicator symbols). */
export function countryFlag(code: CountryCode): string {
  return code
    .toUpperCase()
    .replace(/[A-Z]/g, (c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65));
}

function digitsOnly(text: string): string {
  return text.replace(/\D/g, "");
}

/** Format a national number for a country as an international string (e.g. "+20 100 123 4567"). */
function formatForCountry(nationalDigits: string, country: CountryCode): string {
  if (!nationalDigits) return "";
  const callingCode = getCountryCallingCode(country);
  return new AsYouType().input(`+${callingCode}${nationalDigits}`);
}

/** Read the country and national digits from a stored value (international or local). */
function parseStoredValue(value: string, fallback: CountryCode): { country: CountryCode; nationalDigits: string } {
  const trimmed = value.trim();
  if (!trimmed) return { country: fallback, nationalDigits: "" };
  try {
    const intl = trimmed.startsWith("+") ? parsePhoneNumberFromString(trimmed) : null;
    if (intl?.country) {
      return { country: intl.country, nationalDigits: intl.nationalNumber };
    }
    const local = parsePhoneNumberFromString(trimmed, fallback);
    if (local?.country) {
      return { country: local.country, nationalDigits: local.nationalNumber };
    }
  } catch {
    // Fall through to digit-only handling.
  }
  return { country: fallback, nationalDigits: digitsOnly(trimmed) };
}

export function PhoneInput({
  value,
  onChange,
  defaultCountry = "US" as CountryCode,
  className,
  error,
  countryLabel = "Country code",
  id,
  ...props
}: PhoneInputProps) {
  const parsed = parseStoredValue(value ?? "", defaultCountry);
  const [country, setCountry] = React.useState<CountryCode>(parsed.country);
  const [national, setNational] = React.useState(parsed.nationalDigits);
  const lastEmitted = React.useRef<string>(value ?? "");

  // Follow external value changes (form reset, loaded profile), but not our own edits.
  React.useEffect(() => {
    const incoming = value ?? "";
    if (incoming === lastEmitted.current) return;
    const next = parseStoredValue(incoming, defaultCountry);
    setCountry(next.country);
    setNational(next.nationalDigits);
    lastEmitted.current = incoming;
  }, [value, defaultCountry]);

  const emit = React.useCallback(
    (nextCountry: CountryCode, nextNational: string) => {
      const formatted = formatForCountry(nextNational, nextCountry);
      lastEmitted.current = formatted;
      onChange?.(formatted);
    },
    [onChange],
  );

  const onNumberChange = (text: string) => {
    // Accept "+..." input in any format, or local digits for the selected country.
    let nextCountry = country;
    let digits: string;
    if (text.trim().startsWith("+")) {
      const parsedIntl = parsePhoneNumberFromString(text.trim());
      if (parsedIntl?.country) {
        nextCountry = parsedIntl.country;
        digits = parsedIntl.nationalNumber;
      } else {
        const callingCode = getCountryCallingCode(country);
        const raw = digitsOnly(text);
        digits = raw.startsWith(callingCode) ? raw.slice(callingCode.length) : raw;
      }
    } else {
      digits = digitsOnly(text).replace(/^0+/, "");
    }
    setCountry(nextCountry);
    setNational(digits);
    emit(nextCountry, digits);
  };

  const onCountryChange = (nextCountry: CountryCode) => {
    setCountry(nextCountry);
    emit(nextCountry, national);
  };

  const display = national ? new AsYouType().input(`+${getCountryCallingCode(country)}${national}`) : "";

  return (
    <div
      className={cn(
        "flex h-10 w-full items-stretch overflow-hidden rounded-md border border-input bg-background text-sm shadow-sm transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
        error && "border-destructive",
        className,
      )}
      dir="ltr"
    >
      <label className="sr-only" htmlFor={id ? `${id}-country` : undefined}>
        {countryLabel}
      </label>
      <select
        id={id ? `${id}-country` : undefined}
        aria-label={countryLabel}
        value={country}
        onChange={(e) => onCountryChange(e.target.value as CountryCode)}
        disabled={props.disabled}
        className="h-full max-w-[8.5rem] shrink-0 cursor-pointer appearance-none border-0 border-e border-input bg-muted/50 bg-[length:14px] bg-[right_0.4rem_center] bg-no-repeat ps-2.5 pe-6 text-sm outline-none"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23737373' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
      >
        {COUNTRIES.map((code) => (
          <option key={code} value={code}>
            {countryFlag(code)} +{getCountryCallingCode(code)}
          </option>
        ))}
      </select>
      <Input
        id={id}
        type="tel"
        autoComplete="tel"
        dir="ltr"
        inputMode="tel"
        value={display}
        onChange={(e) => onNumberChange(e.target.value)}
        placeholder={`+${getCountryCallingCode(country)}`}
        className="h-full rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0"
        aria-invalid={error ? "true" : undefined}
        title={countryName(country)}
        {...props}
      />
    </div>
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

export { isValidPhoneNumber };
