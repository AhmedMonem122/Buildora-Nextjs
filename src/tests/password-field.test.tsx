"use client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { PasswordInput } from "@/components/ui/password-field";
import { NextIntlClientProvider } from "next-intl";
import en from "@/i18n/messages/en.json";

function wrap(ui: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("PasswordInput show/hide", () => {
  it("toggles visibility and aria-pressed", async () => {
    const user = userEvent.setup();
    wrap(<PasswordInput id="pw" label="Password" />);
    const input = screen.getByLabelText("Password") as HTMLInputElement;
    expect(input.type).toBe("password");
    const toggle = screen.getByRole("button", { name: /show password/i });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(input.type).toBe("text");
    expect(screen.getByRole("button", { name: /hide password/i })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows accessible error", () => {
    wrap(<PasswordInput id="pw2" label="Password" error="Too short" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Too short");
  });
});

describe("StatusBadge", () => {
  it("renders translated status", async () => {
    const { StatusBadge } = await import("@/components/shared/states");
    wrap(<StatusBadge status="ACTIVE" />);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
