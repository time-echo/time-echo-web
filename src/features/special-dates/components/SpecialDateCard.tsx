"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn, formatLocaleDate } from "@/lib/utils";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { SpecialDateItem } from "@/types/timeecho";
import {
  SpecialDateIllustration,
  getIllustrationBackdropClass,
} from "./SpecialDateIllustration";

export interface SpecialDateCardProps {
  specialDate: SpecialDateItem;
  className?: string;
}

export function SpecialDateCard({
  specialDate,
  className,
}: SpecialDateCardProps) {
  const { locale, t } = useTimeEcho();

  const formattedDate = specialDate.occurrenceDate
    ? formatLocaleDate(`${specialDate.occurrenceDate}T12:00:00`, locale)
    : t("specialDates.anyDate");

  return (
    <Link
      href={`/special-dates/${specialDate.slug}`}
      className={cn(
        "paper-sheet rounded-md p-4 sm:p-5 border border-crease hover:border-wax/60 hover:-translate-y-0.5 hover:shadow-sm text-left flex flex-col justify-between gap-4 transition-all group focus:outline-none focus-visible:border-wax min-w-[235px] sm:min-w-[250px] lg:min-w-0 snap-start",
        className,
      )}
    >
      <div className="space-y-3.5 w-full">
        <div
          className={cn(
            "w-full h-24 rounded-sm border flex items-center justify-center relative overflow-hidden transition-colors",
            getIllustrationBackdropClass(specialDate.slug),
          )}
        >
          <SpecialDateIllustration
            iconSvg={specialDate.iconSvg}
            className="w-14 h-14 transition-transform duration-200 group-hover:scale-105"
          />
        </div>

        <div className="space-y-1.5">
          <span className="postmark-stamp text-[10px] py-0.5 px-2 leading-tight">
            {formattedDate}
          </span>

          <h3 className="font-serif-editorial text-lg font-semibold leading-snug pt-0.5 text-foreground group-hover:text-wax transition-colors">
            {specialDate.title}
          </h3>

          <p className="text-xs font-letter text-foreground-muted leading-relaxed line-clamp-3">
            {specialDate.description}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-dashed border-crease flex items-center justify-between gap-2 w-full text-[11px] font-letter">
        <span className="inline-flex items-center gap-1.5 uppercase tracking-wider font-semibold text-ink group-hover:text-wax transition-colors">
          <span>{t("specialDates.writeCardCta")}</span>
          <ArrowRight
            size={12}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </Link>
  );
}
