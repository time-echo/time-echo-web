"use client";

import React, { useMemo } from "react";
import DOMPurify from "dompurify";
import { cn } from "@/lib/utils";

export interface SpecialDateIllustrationProps {
  iconSvg?: string | null;
  className?: string;
}

const FALLBACK_ICON_SVG = `<svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="14" width="34" height="30" rx="3" fill="#E8DFCE" stroke="#2C485E" stroke-width="1.5"/><path d="M11 23H45" stroke="#2C485E" stroke-width="1.5"/><path d="M20 10V17M36 10V17" stroke="#8E2818" stroke-width="1.7" stroke-linecap="round"/><circle cx="28" cy="33" r="4" fill="#8E2818" fill-opacity="0.3"/></svg>`;

export function getIllustrationBackdropClass(slug: string): string {
  switch (slug) {
    case "new-years-day":
      return "bg-amber-100/70 dark:bg-amber-900/25 border-amber-300/60 dark:border-amber-700/40";
    case "valentines-day":
      return "bg-rose-100/70 dark:bg-rose-900/25 border-rose-300/60 dark:border-rose-700/40";
    case "mothers-day":
      return "bg-emerald-100/60 dark:bg-emerald-900/25 border-emerald-300/50 dark:border-emerald-700/40";
    case "graduation-season":
      return "bg-sky-100/65 dark:bg-sky-900/25 border-sky-300/60 dark:border-sky-700/40";
    case "christmas":
      return "bg-teal-100/60 dark:bg-teal-900/25 border-teal-300/60 dark:border-teal-700/40";
    case "anniversary":
      return "bg-amber-100/60 dark:bg-amber-900/25 border-rose-300/50 dark:border-rose-700/40";
    default:
      return "bg-manila/80 border-manila-border";
  }
}

export function SpecialDateIllustration({
  iconSvg,
  className,
}: SpecialDateIllustrationProps) {
  const safeMarkup = useMemo(() => {
    const raw =
      iconSvg && iconSvg.trim().length > 0 ? iconSvg : FALLBACK_ICON_SVG;
    if (typeof window === "undefined") {
      return raw;
    }
    const sanitized = DOMPurify.sanitize(raw, {
      USE_PROFILES: { svg: true, svgFilters: true },
    });
    return sanitized.trim().length > 0 ? sanitized : FALLBACK_ICON_SVG;
  }, [iconSvg]);

  return (
    <span
      aria-hidden="true"
      suppressHydrationWarning
      className={cn(
        "w-12 h-12 shrink-0 inline-flex items-center justify-center [&>svg]:w-full [&>svg]:h-full",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: safeMarkup }}
    />
  );
}
