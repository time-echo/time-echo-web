"use client";

import React from "react";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { useUpcomingSpecialDates } from "../hooks/useSpecialDatesCatalog";
import { SpecialDateCard } from "./SpecialDateCard";

export function SpecialDatesSection() {
  const { locale, t } = useTimeEcho();
  const { items, isLoading, error } = useUpcomingSpecialDates(locale, 5);

  if (error || (!isLoading && items.length === 0)) {
    return null;
  }

  return (
    <section
      id="special-dates"
      className="space-y-8 max-w-6xl mx-auto scroll-mt-24"
    >
      <div className="text-center space-y-2.5 max-w-xl mx-auto">
        <span className="postmark-stamp text-[10px] py-0.5 px-2.5 inline-block">
          {t("specialDates.sectionBadge")}
        </span>
        <h2 className="font-serif-editorial text-3xl sm:text-4xl text-foreground font-semibold">
          {t("specialDates.sectionTitle")}
        </h2>
        <p className="text-xs sm:text-sm font-letter text-foreground-muted leading-relaxed">
          {t("specialDates.sectionSubtitle")}
        </p>
      </div>

      {isLoading ? (
        <div
          aria-busy="true"
          className="flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="paper-sheet rounded-md p-4 sm:p-5 border border-crease min-w-[235px] sm:min-w-[250px] lg:min-w-0 space-y-3.5 animate-pulse"
            >
              <div className="w-full h-24 rounded-sm bg-crease/30" />
              <div className="h-4 w-24 rounded bg-crease/40" />
              <div className="h-5 w-36 rounded bg-crease/40" />
              <div className="h-10 w-full rounded bg-crease/30" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0">
          {items.map((item) => (
            <SpecialDateCard key={item.slug} specialDate={item} />
          ))}
        </div>
      )}
    </section>
  );
}
