"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLetterComposer, HorizonPreset } from "@/features/capsules";
import {
  clearPendingLetterDraft,
  loadPendingLetterDraft,
} from "../utils/pendingLetterDraft";
import { ArchivalAccordion } from "@/components/ui/ArchivalAccordion";
import { ArchivalLoader } from "@/components/ui/ArchivalLoader";
import { ArchivalDatePicker } from "@/components/ui/ArchivalDatePicker";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { useAuth } from "@/lib/context/AuthContext";
import { track } from "@/lib/analytics";
import {
  Letter,
  PredictionCategory,
  RecipientMode,
  SpecialDateItem,
  SpecialDateQuestion,
} from "@/types/timeecho";
import {
  Calendar,
  Mail,
  AlertCircle,
  Sparkles,
  User,
  Send,
  Gift,
} from "lucide-react";
import { cn, formatLocaleDate } from "@/lib/utils";
import { Stamp, StampPickerModal, useStampCatalog } from "@/components/stamps";
import {
  SpecialDateIllustration,
  SpecialDateQuestionComposer,
  getIllustrationBackdropClass,
  getInitialDraftForQuestions,
  buildQuestionAnswerSubmissions,
  QuestionAnswerDraftMap,
  QuestionAnswerDraftValue,
} from "@/features/special-dates";
import { InspirationPromptLabel } from "./InspirationPromptLabel";
import { useInspirationCatalog } from "../hooks/useInspirationCatalog";

export interface LetterComposerFormProps {
  onSuccess?: (created: Letter) => void;
  showDocketHeader?: boolean;
  className?: string;
  defaultHorizon?: HorizonPreset;
  isAuthenticated?: boolean;
  specialDate?: SpecialDateItem | null;
  specialDateQuestions?: SpecialDateQuestion[];
  isLoadingSpecialDateQuestions?: boolean;
  initialRecipientMode?: RecipientMode;
}

export function LetterComposerForm({
  onSuccess,
  showDocketHeader = true,
  className,
  defaultHorizon,
  isAuthenticated: propIsAuthenticated,
  specialDate = null,
  specialDateQuestions = [],
  isLoadingSpecialDateQuestions = false,
  initialRecipientMode,
}: LetterComposerFormProps) {
  const router = useRouter();
  const { t, locale } = useTimeEcho();
  const { isAuthenticated: authIsAuthenticated } = useAuth();
  const isAuthenticated = propIsAuthenticated ?? authIsAuthenticated;

  const minDate = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }, []);

  const presets: Array<{ id: HorizonPreset; label: string }> = [
    { id: "6m", label: t("letters.six_months") },
    { id: "1y", label: t("letters.one_year") },
    { id: "3y", label: t("letters.three_years") },
    { id: "5y", label: t("letters.five_years") },
    { id: "custom", label: t("letters.custom_date") },
  ];

  const initialComposerValues = React.useMemo(() => {
    const base: Partial<{
      title: string;
      horizonPreset: HorizonPreset;
      scheduledAt: string;
      recipientMode: RecipientMode;
    }> = {};
    if (isAuthenticated && initialRecipientMode) {
      base.recipientMode = initialRecipientMode;
    }
    if (specialDate) {
      const scheduledAt =
        specialDate.occurrenceDate && specialDate.occurrenceDate >= minDate
          ? specialDate.occurrenceDate
          : minDate;
      return {
        ...base,
        title: specialDate.title,
        horizonPreset: "custom" as HorizonPreset,
        scheduledAt,
      };
    }
    if (defaultHorizon) {
      base.horizonPreset = defaultHorizon;
    }
    return Object.keys(base).length > 0 ? base : undefined;
  }, [
    specialDate,
    minDate,
    defaultHorizon,
    isAuthenticated,
    initialRecipientMode,
  ]);

  const {
    form,
    setField,
    setHorizonPreset,
    setEmotionalLevel,
    setPredictions,
    validationErrors,
    isValid,
    isSubmitting,
    isSealing,
    error,
    submitLetter,
  } = useLetterComposer(initialComposerValues);

  const [questionDrafts, setQuestionDrafts] = useState<QuestionAnswerDraftMap>(
    {},
  );

  const effectiveQuestionDrafts = React.useMemo(
    () =>
      specialDateQuestions.length > 0
        ? getInitialDraftForQuestions(specialDateQuestions, questionDrafts)
        : questionDrafts,
    [specialDateQuestions, questionDrafts],
  );

  const handleChangeQuestionAnswer = (
    questionSlug: string,
    val: QuestionAnswerDraftValue,
  ) => {
    setQuestionDrafts((prev) => ({ ...prev, [questionSlug]: val }));
  };

  const searchParams = useSearchParams();
  const { findStamp } = useStampCatalog();
  const {
    inspirations,
    isLoading: isLoadingInspirations,
    findInspiration,
    getRandomInspiration,
  } = useInspirationCatalog();
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isStampPickerOpen, setIsStampPickerOpen] = useState(false);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const hasTrackedCreationStart = useRef(false);
  const hasRestoredPendingDraftRef = useRef(false);

  useEffect(() => {
    if (
      hasRestoredPendingDraftRef.current ||
      !isAuthenticated ||
      Boolean(specialDate)
    ) {
      return;
    }
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled || hasRestoredPendingDraftRef.current) return;
      hasRestoredPendingDraftRef.current = true;
      const draft = loadPendingLetterDraft({ source: "landing" });
      if (!draft || draft.recipientMode !== "other") return;

      setField("recipientMode", "other");
      if (draft.content) setField("content", draft.content);
      if (draft.recipientName) setField("recipientName", draft.recipientName);
      if (draft.recipientEmail)
        setField("recipientEmail", draft.recipientEmail);
      if (draft.senderName) setField("senderName", draft.senderName);
      if (draft.stampId) {
        setField("stampId", draft.stampId);
        setField("stamp_slug", draft.stampId);
      }
      if (draft.selectedPromptId) {
        setSelectedPromptId(draft.selectedPromptId);
      }
      if (draft.horizonPreset === "custom") {
        setField("horizonPreset", "custom");
        if (draft.scheduledAt && draft.scheduledAt >= minDate) {
          setField("scheduledAt", draft.scheduledAt);
        }
      } else if (draft.horizonPreset) {
        setHorizonPreset(draft.horizonPreset);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, specialDate, minDate, setField, setHorizonPreset]);

  const selectedPrompt = findInspiration(selectedPromptId);

  const trackStartIfNeeded = () => {
    if (hasTrackedCreationStart.current) return;
    hasTrackedCreationStart.current = true;
    track("letter_creation_started", {
      source: "composer",
      is_authenticated: Boolean(isAuthenticated),
      locale,
      horizon_preset: form.horizonPreset,
    });
  };

  const handleInspireMe = () => {
    const nextPrompt = getRandomInspiration(selectedPromptId);
    if (!nextPrompt) return;

    setSelectedPromptId(nextPrompt.slug);
    track("inspire_prompt_selected", {
      prompt_id: nextPrompt.slug,
      source: "composer",
      locale,
    });
    requestAnimationFrame(() => {
      contentTextareaRef.current?.focus();
    });
  };

  const handleRemovePrompt = () => {
    setSelectedPromptId(null);
  };

  const selectedStampSlug = form.stamp_slug || form.stampId;
  const selectedStamp = selectedStampSlug
    ? findStamp(selectedStampSlug)
    : undefined;

  useEffect(() => {
    const stampParam = searchParams.get("stamp");
    if (stampParam && !form.stamp_slug && !form.stampId) {
      setField("stampId", stampParam);
      setField("stamp_slug", stampParam);
    }
    const recipientParam = searchParams.get("recipient");
    if (
      isAuthenticated &&
      recipientParam === "other" &&
      !initialRecipientMode &&
      form.recipientMode === "self"
    ) {
      setField("recipientMode", "other");
    }
  }, [
    searchParams,
    form.stamp_slug,
    form.stampId,
    form.recipientMode,
    isAuthenticated,
    initialRecipientMode,
    setField,
  ]);

  const isToOther = isAuthenticated && form.recipientMode === "other";
  const displayRecipientName =
    form.recipientName.trim() || t("recipient.composer.surpriseDefaultName");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);

    if (!isValid) return;

    try {
      const created = await submitLetter(
        specialDate
          ? {
              predictions: [],
              specialDateSlug: specialDate.slug,
              questionAnswers: buildQuestionAnswerSubmissions(
                specialDateQuestions,
                effectiveQuestionDrafts,
              ),
            }
          : undefined,
      );
      clearPendingLetterDraft();
      const nonEmptyPredictions =
        specialDate || isToOther
          ? 0
          : form.predictions.filter((p) => p.prediction.trim() !== "").length;
      const hasEmotionalSnapshot =
        !specialDate &&
        !isToOther &&
        (form.emotionalSnapshot.happinessLevel !== null ||
          form.emotionalSnapshot.anxietyLevel !== null ||
          form.emotionalSnapshot.motivationLevel !== null);
      track("letter_creation_completed", {
        source: "composer",
        has_stamp: Boolean(selectedStampSlug),
        predictions_count: nonEmptyPredictions,
        has_emotional_snapshot: hasEmotionalSnapshot,
        horizon_days: countdownDays,
        is_authenticated: Boolean(isAuthenticated),
        locale,
      });
      if (onSuccess) {
        onSuccess(created);
      } else {
        setTimeout(() => {
          router.push(`/letters/success?id=${encodeURIComponent(created.id)}`);
        }, 1200);
      }
    } catch {}
  };

  const getPrediction = (cat: PredictionCategory) =>
    form.predictions.find((p) => p.category === cat)?.prediction || "";

  const updateCategoryPrediction = (cat: PredictionCategory, text: string) => {
    const existing = form.predictions.filter((p) => p.category !== cat);
    if (text.trim()) {
      setPredictions([...existing, { category: cat, prediction: text }]);
    } else {
      setPredictions(existing);
    }
  };

  const [now] = useState(() => Date.now());

  const targetDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(form.scheduledAt);
  const targetDate = targetDateMatch
    ? new Date(
        Number(targetDateMatch[1]),
        Number(targetDateMatch[2]) - 1,
        Number(targetDateMatch[3]),
      )
    : new Date(form.scheduledAt);
  const formattedDeliveryDate = formatLocaleDate(form.scheduledAt, locale);

  const countdownDays = isNaN(targetDate.getTime())
    ? 0
    : Math.max(
        0,
        Math.ceil((targetDate.getTime() - now) / (1000 * 60 * 60 * 24)),
      );

  const todayFormatted = formatLocaleDate(new Date(now).toISOString(), locale);

  return (
    <div className={cn("space-y-6 max-w-7xl mx-auto font-ui", className)}>
      {showDocketHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-crease pb-6">
          <div className="space-y-1">
            <h1 className="font-serif-editorial text-3xl font-semibold text-foreground tracking-tight">
              {t("letters.form_title")}
            </h1>
            <p className="text-xs font-letter text-foreground-muted tracking-wider">
              {t("letters.form_subtitle")}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-letter text-foreground-muted uppercase tracking-wider">
              {t("letters.deliver_date_prefix")}
            </span>
            <div className="postmark-stamp flex items-center gap-2 px-3 py-1.5 bg-transparent">
              <span
                suppressHydrationWarning
                className="bg-transparent text-xs font-letter font-semibold text-foreground uppercase tracking-wider"
              >
                {form.scheduledAt}
              </span>
              <Calendar size={15} className="text-foreground-muted" />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="paper-sheet rounded-xs p-5 border border-wax/40 bg-wax/5 text-foreground font-letter text-xs flex items-center gap-2 shadow-xs">
          <AlertCircle size={16} className="text-wax shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 paper-sheet rounded-xs p-6 sm:p-10 space-y-6 border border-crease shadow-xs">
            <div className="flex items-start justify-between border-b border-crease pb-4 gap-4">
              <div className="space-y-1">
                <h2 className="font-serif-editorial text-2xl font-semibold text-foreground">
                  {t("letters.form_letter_heading")}
                </h2>
                <span
                  suppressHydrationWarning
                  className="postmark-stamp text-xs py-0.5 px-2.5 inline-block"
                >
                  {todayFormatted}
                </span>
              </div>

              <div className="shrink-0 flex flex-col items-end">
                {selectedStampSlug ? (
                  <div className="group relative flex flex-col items-center">
                    <Stamp
                      key={selectedStampSlug}
                      slug={selectedStampSlug}
                      svgContent={
                        selectedStamp?.svg_content || selectedStamp?.svgContent
                      }
                      name={selectedStamp?.name}
                      categorySlug={
                        selectedStamp?.category_slug ||
                        selectedStamp?.categorySlug
                      }
                      size="md"
                      interactive
                      animateAffix
                      rotation={2.5}
                      onClick={() => setIsStampPickerOpen(true)}
                    />
                    <button
                      type="button"
                      onClick={() => setIsStampPickerOpen(true)}
                      className="mt-1 font-letter text-[10px] text-foreground-muted hover:text-ink transition-colors cursor-pointer"
                    >
                      {t("stamps.changeStamp")}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsStampPickerOpen(true)}
                    aria-label={t("stamps.addStamp")}
                    className="w-[72px] h-[90px] border-2 border-dashed border-crease hover:border-wax hover:bg-manila/50 rounded-xs flex flex-col items-center justify-center gap-1.5 text-foreground-muted hover:text-wax transition-all cursor-pointer group select-none shadow-2xs"
                  >
                    <div className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                      +
                    </div>
                    <span className="font-letter text-[9px] uppercase tracking-wider font-semibold text-center leading-tight px-1">
                      {t("stamps.addStamp")}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {isAuthenticated ? (
              <div className="space-y-4 border-b border-crease pb-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs font-letter uppercase tracking-wider font-semibold text-foreground-muted">
                    {t("recipient.composer.toggleLabel")}
                  </span>
                  <div
                    role="tablist"
                    aria-label={t("recipient.composer.toggleLabel")}
                    className="inline-grid grid-cols-2 rounded-xs border border-crease bg-manila/40 p-1 gap-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={!isToOther}
                      onClick={() => setField("recipientMode", "self")}
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xs text-xs font-letter font-semibold uppercase tracking-wider transition-all cursor-pointer",
                        !isToOther
                          ? "bg-wax text-on-wax shadow-2xs"
                          : "text-foreground-muted hover:text-foreground hover:bg-manila/60",
                      )}
                    >
                      <User size={14} />
                      <span>{t("recipient.composer.toMyself")}</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isToOther}
                      onClick={() => setField("recipientMode", "other")}
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xs text-xs font-letter font-semibold uppercase tracking-wider transition-all cursor-pointer",
                        isToOther
                          ? "bg-wax text-on-wax shadow-2xs"
                          : "text-foreground-muted hover:text-foreground hover:bg-manila/60",
                      )}
                    >
                      <Send size={14} />
                      <span>{t("recipient.composer.toSomeoneElse")}</span>
                    </button>
                  </div>
                </div>

                {isToOther && (
                  <div className="archival-folder rounded-xs border border-manila-border p-4 sm:p-5 space-y-4 animate-fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="recipient-name-input"
                            className="text-[11px] font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                          >
                            {t("recipient.composer.recipientNameLabel")}
                          </label>
                          <span className="text-[10px] font-letter text-foreground-muted">
                            {form.recipientName.length} / 50
                          </span>
                        </div>
                        <input
                          id="recipient-name-input"
                          type="text"
                          value={form.recipientName}
                          onChange={(e) =>
                            setField("recipientName", e.target.value)
                          }
                          placeholder={t(
                            "recipient.composer.recipientNamePlaceholder",
                          )}
                          maxLength={50}
                          data-ph-no-capture="true"
                          className={cn(
                            "w-full paper-sheet border border-crease rounded-xs px-3 py-2.5 text-xs font-letter text-foreground placeholder:text-foreground-muted/45 focus:border-wax focus:outline-none transition-colors",
                            hasAttemptedSubmit &&
                              validationErrors.recipientName &&
                              "border-wax bg-wax/5",
                          )}
                        />
                        {hasAttemptedSubmit &&
                          validationErrors.recipientName && (
                            <p className="text-xs text-wax font-mono">
                              {validationErrors.recipientName}
                            </p>
                          )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="recipient-email-input"
                          className="text-[11px] font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                        >
                          {t("recipient.composer.recipientEmailLabel")} *
                        </label>
                        <input
                          id="recipient-email-input"
                          type="email"
                          value={form.recipientEmail}
                          onChange={(e) =>
                            setField("recipientEmail", e.target.value)
                          }
                          placeholder={t(
                            "recipient.composer.recipientEmailPlaceholder",
                          )}
                          maxLength={254}
                          required
                          data-ph-no-capture="true"
                          className={cn(
                            "w-full paper-sheet border border-crease rounded-xs px-3 py-2.5 text-xs font-letter text-foreground placeholder:text-foreground-muted/45 focus:border-wax focus:outline-none transition-colors",
                            hasAttemptedSubmit &&
                              validationErrors.recipientEmail &&
                              "border-wax bg-wax/5",
                          )}
                        />
                        {hasAttemptedSubmit &&
                          validationErrors.recipientEmail && (
                            <p className="text-xs text-wax font-mono">
                              {validationErrors.recipientEmail}
                            </p>
                          )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="sender-name-input"
                          className="text-[11px] font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                        >
                          {t("recipient.composer.senderNameLabel")}
                        </label>
                        <span className="text-[10px] font-letter text-foreground-muted">
                          {form.senderName.length} / 50
                        </span>
                      </div>
                      <input
                        id="sender-name-input"
                        type="text"
                        value={form.senderName}
                        onChange={(e) => setField("senderName", e.target.value)}
                        placeholder={t(
                          "recipient.composer.senderNamePlaceholder",
                        )}
                        maxLength={50}
                        data-ph-no-capture="true"
                        className={cn(
                          "w-full paper-sheet border border-crease rounded-xs px-3 py-2.5 text-xs font-letter text-foreground placeholder:text-foreground-muted/45 focus:border-wax focus:outline-none transition-colors",
                          hasAttemptedSubmit &&
                            validationErrors.senderName &&
                            "border-wax bg-wax/5",
                        )}
                      />
                      {hasAttemptedSubmit && validationErrors.senderName && (
                        <p className="text-xs text-wax font-mono">
                          {validationErrors.senderName}
                        </p>
                      )}
                    </div>

                    <div className="flex items-start gap-2.5 pt-2 border-t border-manila-border text-xs font-letter text-foreground-muted">
                      <Gift size={15} className="text-wax shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-semibold text-foreground uppercase tracking-wider text-[10px]">
                          {t("recipient.composer.surpriseTitle")}
                        </p>
                        <p className="leading-relaxed">
                          {t("recipient.composer.surpriseNotice", {
                            name: displayRecipientName,
                            date: formattedDeliveryDate,
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="archival-folder rounded-xs border border-manila-border px-3.5 py-2.5 text-xs font-letter text-foreground-muted flex items-center gap-2">
                <Send size={13} className="text-ink shrink-0" />
                <span>{t("recipient.composer.guestHint")}</span>
              </div>
            )}

            {specialDate && (
              <div className="archival-folder rounded-xs border border-manila-border border-l-4 border-l-wax p-4 flex items-start gap-3.5 animate-fade-in">
                <div
                  className={cn(
                    "w-14 h-14 rounded-xs border flex items-center justify-center shrink-0",
                    getIllustrationBackdropClass(specialDate.slug),
                  )}
                >
                  <SpecialDateIllustration
                    iconSvg={specialDate.iconSvg}
                    className="w-10 h-10"
                  />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="postmark-stamp text-[10px] py-0.5 px-2 leading-tight">
                      {specialDate.occurrenceDate
                        ? formatLocaleDate(
                            `${specialDate.occurrenceDate}T12:00:00`,
                            locale,
                          )
                        : t("specialDates.anyDate")}
                    </span>
                    <span className="text-[10px] font-letter uppercase tracking-wider text-foreground-muted">
                      {t(`specialDates.categories.${specialDate.category}`)}
                    </span>
                  </div>
                  <h3 className="font-serif-editorial text-lg font-semibold text-foreground leading-snug">
                    {specialDate.title}
                  </h3>
                  <p className="text-xs font-letter text-foreground-muted leading-relaxed">
                    {specialDate.description}
                  </p>
                  {specialDate.questionsCount > 0 && (
                    <p className="text-[11px] font-letter uppercase tracking-wider font-semibold text-wax pt-0.5">
                      {t("specialDates.includedQuestions", {
                        count:
                          specialDateQuestions.length ||
                          specialDate.questionsCount,
                      })}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="letter-title-input"
                  className="text-xs font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                >
                  {t("letters.title_label")} *
                </label>
                <span
                  id="title_counter"
                  className="text-[11px] font-letter text-foreground-muted"
                >
                  {form.title.length} / 100
                </span>
              </div>
              <input
                id="letter-title-input"
                type="text"
                value={form.title}
                onChange={(e) => {
                  trackStartIfNeeded();
                  setField("title", e.target.value);
                }}
                placeholder={t("letters.title_placeholder")}
                minLength={3}
                maxLength={100}
                required
                data-ph-no-capture="true"
                className={cn(
                  "w-full border-b-2 border-crease rounded-none bg-transparent px-1 py-2 font-serif-editorial text-xl font-semibold text-foreground placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none transition-colors",
                  hasAttemptedSubmit &&
                    validationErrors.title &&
                    "border-wax bg-wax/5",
                )}
              />
              {hasAttemptedSubmit && validationErrors.title && (
                <p className="text-xs text-wax font-mono pt-1">
                  {validationErrors.title}
                </p>
              )}
            </div>

            <div className="space-y-2 relative">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="letter_content_area"
                  className="text-xs font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                >
                  {t("letters.content_label")} *
                </label>
                <button
                  type="button"
                  onClick={handleInspireMe}
                  disabled={isLoadingInspirations && inspirations.length === 0}
                  aria-label={t("inspireMe.buttonAria")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs border border-crease bg-manila/50 hover:border-wax hover:bg-manila text-foreground font-letter text-[11px] font-semibold tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles size={13} className="text-wax shrink-0" />
                  <span>{t("inspireMe.buttonLabel")}</span>
                </button>
              </div>
              {selectedPrompt && (
                <InspirationPromptLabel
                  promptText={selectedPrompt.text}
                  onRemove={handleRemovePrompt}
                />
              )}
              <textarea
                id="letter_content_area"
                ref={contentTextareaRef}
                value={form.content}
                onChange={(e) => {
                  trackStartIfNeeded();
                  setField("content", e.target.value);
                }}
                placeholder={
                  selectedPrompt
                    ? ""
                    : specialDate?.letterPlaceholder ||
                      (isToOther
                        ? t("recipient.composer.contentPlaceholder")
                        : t("letters.content_placeholder_form"))
                }
                rows={15}
                minLength={80}
                maxLength={2000}
                data-ph-no-capture="true"
                className="w-full p-5 sm:p-6 rounded-xs bg-transparent border border-crease font-letter text-sm leading-loose text-foreground placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none transition-all shadow-inner"
                required
                aria-required="true"
                aria-describedby="char_counter"
              />
              <div
                className="flex justify-between items-center text-[11px] font-letter text-foreground-muted pt-1"
                aria-live="polite"
                aria-atomic="true"
              >
                <span className="italic">
                  {isToOther
                    ? t("recipient.composer.contentPrivacyNote", {
                        name: displayRecipientName,
                      })
                    : t("letters.only_you_can_see")}
                </span>
                <span id="char_counter">
                  {t("letters.min_chars_progress", {
                    count: form.content.length,
                  })}
                </span>
              </div>
              {hasAttemptedSubmit && validationErrors.content && (
                <p className="text-xs text-wax font-mono pt-1">
                  {validationErrors.content}
                </p>
              )}
            </div>

            <div className="space-y-2.5 border-t border-crease pt-5 font-letter">
              <label className="text-xs font-letter font-semibold text-foreground uppercase tracking-wider block">
                {t("letters.when_do_you_want_it")}
              </label>
              {!specialDate && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {presets.map((p) => {
                    const isSelected = form.horizonPreset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setHorizonPreset(p.id)}
                        className={cn(
                          "py-2 rounded-xs border text-xs uppercase tracking-wider transition-all cursor-pointer font-letter",
                          isSelected
                            ? "border-wax bg-wax text-on-wax font-semibold shadow-2xs"
                            : "border-crease hover:bg-manila/40 text-foreground bg-transparent",
                        )}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {(specialDate || form.horizonPreset === "custom") && (
                <div
                  className={cn(
                    "archival-folder rounded-xs p-3 border border-manila-border animate-fade-in",
                    !specialDate && "mt-2",
                  )}
                >
                  <label
                    htmlFor="custom-date-input"
                    className="text-[10px] text-foreground-muted font-letter uppercase tracking-wider block mb-1 font-semibold"
                  >
                    {t("letters.choose_specific_date")}
                  </label>
                  <ArchivalDatePicker
                    id="custom-date-input"
                    value={form.scheduledAt}
                    onChange={(date) => setField("scheduledAt", date)}
                    min={minDate}
                    locale={locale}
                    hasError={Boolean(
                      hasAttemptedSubmit && validationErrors.scheduledAt,
                    )}
                    placeholder={t("letters.choose_specific_date")}
                  />
                  {hasAttemptedSubmit && validationErrors.scheduledAt && (
                    <p className="text-xs text-wax font-mono pt-1">
                      {validationErrors.scheduledAt}
                    </p>
                  )}
                </div>
              )}
            </div>

            {!isAuthenticated && (
              <div className="space-y-2 border-t border-crease pt-5 font-letter">
                <label
                  htmlFor="letter-email-input"
                  className="text-xs font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                >
                  {t("letters.label_email")} *
                </label>
                <input
                  id="letter-email-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  placeholder={t("letters.email_placeholder_form")}
                  required
                  className={cn(
                    "w-full border border-crease rounded-xs bg-transparent text-foreground placeholder:text-foreground-muted/40 text-xs px-3 py-2.5 font-letter focus:border-wax focus:outline-none transition-colors",
                    hasAttemptedSubmit &&
                      validationErrors.email &&
                      "border-wax bg-wax/5",
                  )}
                />
                <p className="text-[11px] font-letter text-foreground-muted">
                  {t("letters.label_email_help")}
                </p>
                {hasAttemptedSubmit && validationErrors.email && (
                  <p className="text-xs text-wax font-mono pt-1">
                    {validationErrors.email}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {specialDate ? (
              isLoadingSpecialDateQuestions &&
              specialDateQuestions.length === 0 ? (
                <div
                  aria-busy="true"
                  className="archival-folder rounded-xs border border-manila-border border-l-4 border-l-wax p-4 sm:p-5 space-y-3 animate-pulse"
                >
                  <div className="h-4 w-36 rounded bg-crease/40" />
                  <div className="h-3 w-56 rounded bg-crease/30" />
                  <div className="space-y-2.5 pt-2">
                    <div className="h-14 w-full rounded bg-crease/30" />
                    <div className="h-14 w-full rounded bg-crease/30" />
                  </div>
                </div>
              ) : (
                <SpecialDateQuestionComposer
                  specialDate={specialDate}
                  questions={specialDateQuestions}
                  drafts={effectiveQuestionDrafts}
                  onChangeAnswer={handleChangeQuestionAnswer}
                />
              )
            ) : isToOther ? (
              <div className="archival-folder rounded-xs p-5 space-y-2.5 border border-manila-border text-xs font-letter animate-fade-in">
                <div className="flex items-center gap-2 text-ink">
                  <Gift size={15} className="text-wax shrink-0" />
                  <span className="font-semibold uppercase tracking-wider text-[11px] text-foreground">
                    {t("recipient.composer.annexHiddenTitle")}
                  </span>
                </div>
                <p className="text-foreground-muted leading-relaxed">
                  {t("recipient.composer.annexHiddenDesc")}
                </p>
              </div>
            ) : (
              <>
                <ArchivalAccordion
                  folio={t("letters.annex_1")}
                  title={t("letters.predictions_heading")}
                  subtitle={t("letters.predictions_subtitle_form")}
                  defaultOpen={true}
                >
                  <div className="space-y-3.5 text-xs font-letter">
                    <div className="space-y-1">
                      <label
                        htmlFor="pred-city"
                        className="font-semibold text-foreground/80 flex items-center gap-1.5"
                      >
                        <span className="text-foreground-muted">01.</span>
                        <span>{t("letters.prediction_city_label")}</span>
                      </label>
                      <input
                        id="pred-city"
                        type="text"
                        value={getPrediction("city")}
                        onChange={(e) =>
                          updateCategoryPrediction("city", e.target.value)
                        }
                        placeholder={t("letters.prediction_placeholder")}
                        className="w-full paper-sheet rounded-xs px-3 py-2 text-xs border border-crease text-foreground font-letter placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="pred-career"
                        className="font-semibold text-foreground/80 flex items-center gap-1.5"
                      >
                        <span className="text-foreground-muted">02.</span>
                        <span>{t("letters.prediction_work_label")}</span>
                      </label>
                      <input
                        id="pred-career"
                        type="text"
                        value={getPrediction("career")}
                        onChange={(e) =>
                          updateCategoryPrediction("career", e.target.value)
                        }
                        placeholder={t("letters.prediction_placeholder")}
                        className="w-full paper-sheet rounded-xs px-3 py-2 text-xs border border-crease text-foreground font-letter placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="pred-salary"
                        className="font-semibold text-foreground/80 flex items-center gap-1.5"
                      >
                        <span className="text-foreground-muted">03.</span>
                        <span>{t("letters.prediction_income_label_form")}</span>
                      </label>
                      <input
                        id="pred-salary"
                        type="text"
                        value={getPrediction("salary")}
                        onChange={(e) =>
                          updateCategoryPrediction("salary", e.target.value)
                        }
                        placeholder={t("letters.prediction_placeholder")}
                        className="w-full paper-sheet rounded-xs px-3 py-2 text-xs border border-crease text-foreground font-letter placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="pred-relationship"
                        className="font-semibold text-foreground/80 flex items-center gap-1.5"
                      >
                        <span className="text-foreground-muted">04.</span>
                        <span>
                          {t("letters.prediction_relationship_label_form")}
                        </span>
                      </label>
                      <input
                        id="pred-relationship"
                        type="text"
                        value={getPrediction("relationship")}
                        onChange={(e) =>
                          updateCategoryPrediction(
                            "relationship",
                            e.target.value,
                          )
                        }
                        placeholder={t("letters.prediction_placeholder")}
                        className="w-full paper-sheet rounded-xs px-3 py-2 text-xs border border-crease text-foreground font-letter placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="pred-achievement"
                        className="font-semibold text-foreground/80 flex items-center gap-1.5"
                      >
                        <span className="text-foreground-muted">05.</span>
                        <span>
                          {t("letters.prediction_achievement_label_form")}
                        </span>
                      </label>
                      <input
                        id="pred-achievement"
                        type="text"
                        value={getPrediction("achievement")}
                        onChange={(e) =>
                          updateCategoryPrediction(
                            "achievement",
                            e.target.value,
                          )
                        }
                        placeholder={t("letters.prediction_placeholder")}
                        className="w-full paper-sheet rounded-xs px-3 py-2 text-xs border border-crease text-foreground font-letter placeholder:text-foreground-muted/40 focus:border-wax focus:outline-none"
                      />
                    </div>
                  </div>
                </ArchivalAccordion>

                <ArchivalAccordion
                  folio={t("letters.annex_2")}
                  title={t("letters.emotional_snapshot_heading")}
                  subtitle={t("letters.feeling_now_short")}
                  defaultOpen={true}
                >
                  <div className="space-y-4 font-letter text-xs">
                    <div className="space-y-1">
                      <div className="flex justify-between items-center font-semibold text-foreground/80">
                        <span>{t("letters.emotion_happiness")}</span>
                        <span
                          className="text-foreground-muted"
                          aria-live="polite"
                        >
                          {form.emotionalSnapshot.happinessLevel ?? 0} / 10
                        </span>
                      </div>
                      <input
                        type="range"
                        min={
                          form.emotionalSnapshot.happinessLevel === null ? 0 : 1
                        }
                        max={10}
                        value={form.emotionalSnapshot.happinessLevel ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 1) {
                            setEmotionalLevel("happinessLevel", val);
                          }
                        }}
                        aria-label={t("letters.emotion_happiness")}
                        className="range range-xs cursor-pointer w-full accent-wax"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center font-semibold text-foreground/80">
                        <span>{t("letters.emotion_anxiety")}</span>
                        <span
                          className="text-foreground-muted"
                          aria-live="polite"
                        >
                          {form.emotionalSnapshot.anxietyLevel ?? 0} / 10
                        </span>
                      </div>
                      <input
                        type="range"
                        min={
                          form.emotionalSnapshot.anxietyLevel === null ? 0 : 1
                        }
                        max={10}
                        value={form.emotionalSnapshot.anxietyLevel ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 1) {
                            setEmotionalLevel("anxietyLevel", val);
                          }
                        }}
                        aria-label={t("letters.emotion_anxiety")}
                        className="range range-xs cursor-pointer w-full accent-wax"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center font-semibold text-foreground/80">
                        <span>{t("letters.emotion_motivation")}</span>
                        <span
                          className="text-foreground-muted"
                          aria-live="polite"
                        >
                          {form.emotionalSnapshot.motivationLevel ?? 0} / 10
                        </span>
                      </div>
                      <input
                        type="range"
                        min={
                          form.emotionalSnapshot.motivationLevel === null
                            ? 0
                            : 1
                        }
                        max={10}
                        value={form.emotionalSnapshot.motivationLevel ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 1) {
                            setEmotionalLevel("motivationLevel", val);
                          }
                        }}
                        aria-label={t("letters.emotion_motivation")}
                        className="range range-xs cursor-pointer w-full accent-wax"
                      />
                    </div>
                  </div>
                </ArchivalAccordion>
              </>
            )}

            <div className="paper-sheet rounded-xs p-5 space-y-3 text-xs font-letter border border-crease shadow-2xs">
              <span className="text-[10px] font-semibold text-foreground-muted uppercase tracking-widest block">
                {t("letters.summary_heading")}
              </span>

              <div className="space-y-2 border-t border-crease pt-2 text-foreground/80">
                {isToOther && (
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-foreground-muted">
                      {t("recipient.composer.summaryRecipientLabel")}:
                    </span>
                    <span className="font-semibold text-foreground truncate">
                      {displayRecipientName}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-foreground-muted">
                    {t("letters.summary_opening_label")}:
                  </span>
                  <span
                    suppressHydrationWarning
                    className="font-semibold text-foreground truncate"
                  >
                    {formattedDeliveryDate}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-foreground-muted">
                    {t("letters.summary_time_label")}:
                  </span>
                  <span
                    suppressHydrationWarning
                    className="font-semibold text-foreground truncate"
                  >
                    {`${countdownDays} ${t("common.days")}`}
                  </span>
                </div>

                <div className="flex justify-between items-center gap-2">
                  <span className="text-foreground-muted">
                    {t("letters.summary_privacy_label")}:
                  </span>
                  <span className="font-semibold text-foreground text-right">
                    {isToOther
                      ? t("recipient.composer.summaryPrivacyOther", {
                          name: displayRecipientName,
                        })
                      : t("letters.only_you_can_see")}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || isSealing}
                className={cn(
                  "btn bg-wax hover:bg-wax-hover text-on-wax rounded-xs py-3.5 px-6 text-xs font-semibold tracking-widest uppercase border-none cursor-pointer w-full min-h-[46px] shadow-xs font-letter inline-flex items-center justify-center gap-2 transition-colors",
                  (isSubmitting || isSealing) &&
                    "opacity-70 cursor-not-allowed",
                )}
              >
                <Mail size={16} />
                <span>
                  {isSealing
                    ? t("composer.sealingButton")
                    : isToOther
                      ? form.recipientName.trim()
                        ? t("recipient.composer.submitButton", {
                            name: form.recipientName.trim(),
                          })
                        : t("recipient.composer.submitButtonGeneric")
                      : t("letters.btn_save_letter")}
                </span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {isSealing && (
        <ArchivalLoader
          variant="full"
          className="fixed inset-0 z-50"
          title={t("composer.sealingVaultModalTitle")}
          subtitle={t("composer.sealingVaultModalDesc")}
        />
      )}

      <StampPickerModal
        isOpen={isStampPickerOpen}
        onClose={() => setIsStampPickerOpen(false)}
        selectedStampId={selectedStampSlug || undefined}
        onSelectStamp={(slug) => {
          setField("stampId", slug || null);
          setField("stamp_slug", slug || null);
          if (slug) {
            const stampInfo = findStamp(slug);
            track("stamp_selected", {
              stamp_slug: slug,
              category_slug:
                stampInfo?.category_slug || stampInfo?.categorySlug,
              source: "composer",
            });
          }
        }}
      />
    </div>
  );
}
