"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { LetterComposerForm } from "@/features/capsules";
import {
  SpecialDateSelector,
  useSpecialDateDetail,
} from "@/features/special-dates";
import { ComposerSkeleton } from "@/components/skeletons";
import { SpecialDateItem } from "@/types/timeecho";

export default function NewLetterPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { locale } = useTimeEcho();
  const [selectedSpecialDateSlug, setSelectedSpecialDateSlug] = useState<
    string | null
  >(null);
  const [selectedSpecialDateItem, setSelectedSpecialDateItem] =
    useState<SpecialDateItem | null>(null);

  const { detail: specialDateDetail, isLoading: isLoadingSpecialDateDetail } =
    useSpecialDateDetail(selectedSpecialDateSlug, locale);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  if (isAuthLoading) {
    return <ComposerSkeleton />;
  }

  const activeSpecialDate = selectedSpecialDateSlug
    ? (specialDateDetail ?? selectedSpecialDateItem)
    : null;
  const activeQuestions = selectedSpecialDateSlug
    ? (specialDateDetail?.questions ?? [])
    : [];

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6 font-ui animate-fade-in text-foreground">
      <SpecialDateSelector
        selectedSlug={selectedSpecialDateSlug}
        onChange={(slug, item) => {
          setSelectedSpecialDateSlug(slug);
          setSelectedSpecialDateItem(item);
        }}
      />

      <LetterComposerForm
        key={selectedSpecialDateSlug ?? "standard"}
        isAuthenticated={isAuthenticated}
        specialDate={activeSpecialDate}
        specialDateQuestions={activeQuestions}
        isLoadingSpecialDateQuestions={
          Boolean(selectedSpecialDateSlug) && isLoadingSpecialDateDetail
        }
      />
    </div>
  );
}
