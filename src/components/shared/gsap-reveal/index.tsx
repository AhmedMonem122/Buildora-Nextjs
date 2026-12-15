"use client";
import * as React from "react";
import { prefersReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

/**
 * GSAP reveal wrapper.
 * - Content is visible by default (gsap.from), so SSR/no-JS/animation-failure never hides content.
 * - Respects prefers-reduced-motion: animations are skipped entirely.
 * - Uses gsap.context() with revert() cleanup (Strict Mode safe, no duplicates on remount).
 * - ScrollTrigger is lazy-loaded only when `scroll` is true.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
  scroll = false,
  stagger,
  as: _as,
  ...props
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  scroll?: boolean;
  /** When set, animate descendants matching this selector with stagger instead of the wrapper. */
  stagger?: string;
  as?: "div" | "section" | "li";
} & React.HTMLAttributes<HTMLDivElement>) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let cancelled = false;
    let ctx: { revert: () => void } | undefined;

    void (async () => {
      const gsap = (await import("gsap")).default;
      if (cancelled || !ref.current) return;
      let triggerStart: string | undefined;
      if (scroll) {
        const mod = await import("gsap/ScrollTrigger");
        if (cancelled || !ref.current) return;
        gsap.registerPlugin(mod.ScrollTrigger);
        triggerStart = "top 88%";
      }
      ctx = gsap.context(() => {
        const targets = stagger ? el.querySelectorAll(stagger) : el;
        if (!targets || (targets instanceof NodeList && targets.length === 0)) return;
        gsap.from(targets, {
          opacity: 0,
          y,
          duration: 0.55,
          delay,
          stagger: stagger ? 0.07 : 0,
          ease: "power2.out",
          clearProps: "opacity,transform",
          ...(triggerStart
            ? { scrollTrigger: { trigger: el, start: triggerStart, once: true } }
            : {}),
        });
      }, el);
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [delay, y, scroll, stagger]);

  void _as;
  return (
    <div ref={ref} className={cn(className)} {...props}>
      {children}
    </div>
  );
}

/** Subtle entrance for dashboard panels (no scroll trigger). */
export function DashboardEntrance({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Reveal className={className} y={10} delay={0.02}>
      {children}
    </Reveal>
  );
}
