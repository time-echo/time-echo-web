"use client";

import React, { use, useState, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Send,
  Gift,
  AlertCircle,
} from "lucide-react";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { useAuth } from "@/lib/context/AuthContext";
import { ApiError } from "@/lib/repositories/HttpApiRepository";
import { setPostLoginRedirectCookie } from "@/lib/authRedirect";
import { RecipientMode } from "@/types/timeecho";
import { cn, formatLocaleDate } from "@/lib/utils";
import { Stamp, StampPickerModal, useStampCatalog } from "@/components/stamps";
import { ArchivalLoader } from "@/components/ui/ArchivalLoader";
import { ArchivalDatePicker } from "@/components/ui/ArchivalDatePicker";
import {
  InspirationPromptLabel,
  clearPendingLetterDraft,
  loadPendingLetterDraft,
  savePendingLetterDraft,
  useInspirationCatalog,
} from "@/features/capsules";
import {
  SpecialDateCard,
  SpecialDateIllustration,
  SpecialDateQuestionComposer,
  getIllustrationBackdropClass,
  useSpecialDateDetail,
  useUpcomingSpecialDates,
  getInitialDraftForQuestions,
  buildQuestionAnswerSubmissions,
  QuestionAnswerDraftMap,
  QuestionAnswerDraftValue,
} from "@/features/special-dates";

interface SpecialDateLandingPageProps {
  params: Promise<{ slug: string }>;
}

export default function SpecialDateLandingPage({
  params,
}: SpecialDateLandingPageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const { locale, createCapsule, t } = useTimeEcho();
  const { user, isAuthenticated } = useAuth();

  const { detail: specialDate, isLoading } = useSpecialDateDetail(slug, locale);
  const { items: upcomingDates } = useUpcomingSpecialDates(locale, 8);

  const otherSpecialDates = useMemo(
    () => upcomingDates.filter((item) => item.slug !== slug).slice(0, 4),
    [upcomingDates, slug],
  );

  const [drafts, setDrafts] = useState<QuestionAnswerDraftMap>({});
  const [content, setContent] = useState("");
  const [email, setEmail] = useState("");
  const [recipientMode, setRecipientMode] = useState<RecipientMode>("self");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [minCustomDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [customDeliveryDate, setCustomDeliveryDate] = useState<string | null>(
    null,
  );
  const [selectedStampId, setSelectedStampId] = useState<string | null>(null);
  const [isStampPickerOpen, setIsStampPickerOpen] = useState<boolean>(false);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);

  const { findStamp } = useStampCatalog();
  const {
    inspirations,
    isLoading: isLoadingInspirations,
    findInspiration,
    getRandomInspiration,
  } = useInspirationCatalog();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const restoredSlugRef = useRef<string | null>(null);

  const currentStamp = selectedStampId ? findStamp(selectedStampId) : undefined;
  const selectedPrompt = findInspiration(selectedPromptId);

  const defaultDeliveryDate =
    specialDate?.occurrenceDate && specialDate.occurrenceDate >= minCustomDate
      ? specialDate.occurrenceDate
      : minCustomDate;
  const deliveryDate = customDeliveryDate ?? defaultDeliveryDate;

  useEffect(() => {
    if (restoredSlugRef.current === slug) return;
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled || restoredSlugRef.current === slug) return;
      restoredSlugRef.current = slug;
      const draft = loadPendingLetterDraft({
        source: "special_date",
        specialDateSlug: slug,
      });
      if (!draft) return;

      setRecipientMode(draft.recipientMode);
      if (draft.content) setContent(draft.content);
      if (draft.recipientName) setRecipientName(draft.recipientName);
      if (draft.recipientEmail) setRecipientEmail(draft.recipientEmail);
      if (draft.senderName) setSenderName(draft.senderName);
      if (draft.scheduledAt && draft.scheduledAt >= minCustomDate) {
        setCustomDeliveryDate(draft.scheduledAt);
      }
      if (draft.stampId) setSelectedStampId(draft.stampId);
      if (draft.selectedPromptId) setSelectedPromptId(draft.selectedPromptId);
      if (
        draft.questionDrafts &&
        Object.keys(draft.questionDrafts).length > 0
      ) {
        setDrafts(draft.questionDrafts);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [slug, minCustomDate]);

  useEffect(() => {
    if (restoredSlugRef.current !== slug) return;
    if (isAuthenticated || recipientMode !== "other") return;

    const hasQuestionInput = Object.values(drafts).some((val) => {
      if (Array.isArray(val)) return val.length > 0;
      if (typeof val === "number") return true;
      return typeof val === "string" && val.trim().length > 0;
    });

    const hasAnyInput = Boolean(
      content.trim() ||
      recipientName.trim() ||
      recipientEmail.trim() ||
      senderName.trim() ||
      selectedStampId ||
      selectedPromptId ||
      hasQuestionInput,
    );
    if (!hasAnyInput) return;

    savePendingLetterDraft({
      source: "special_date",
      specialDateSlug: slug,
      recipientMode,
      content,
      recipientName,
      recipientEmail,
      senderName,
      scheduledAt: deliveryDate,
      horizonPreset: "custom",
      showCustomDate: true,
      stampId: selectedStampId,
      selectedPromptId,
      questionDrafts: drafts,
    });
  }, [
    slug,
    isAuthenticated,
    recipientMode,
    content,
    recipientName,
    recipientEmail,
    senderName,
    deliveryDate,
    selectedStampId,
    selectedPromptId,
    drafts,
  ]);

  const effectiveDrafts = useMemo(
    () =>
      specialDate
        ? getInitialDraftForQuestions(specialDate.questions, drafts)
        : drafts,
    [specialDate, drafts],
  );

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-16">
        <ArchivalLoader
          title={t("specialDates.sectionTitle")}
          subtitle={t("specialDates.sectionSubtitle")}
        />
      </div>
    );
  }

  if (!specialDate) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-6 font-ui animate-fade-in text-foreground">
        <div className="paper-sheet rounded-xs border border-crease p-8 space-y-4">
          <h1 className="font-serif-editorial text-3xl font-semibold text-foreground">
            {t("specialDates.notFoundTitle")}
          </h1>
          <p className="text-xs sm:text-sm font-letter text-foreground-muted leading-relaxed">
            {t("specialDates.notFoundDesc")}
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xs bg-wax hover:bg-wax-hover text-on-wax text-xs font-letter font-semibold uppercase tracking-widest transition-colors"
            >
              <ArrowLeft size={14} />
              <span>{t("specialDates.backToHome")}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const formattedOccurrenceDate = specialDate.occurrenceDate
    ? formatLocaleDate(`${specialDate.occurrenceDate}T12:00:00`, locale)
    : t("specialDates.anyDate");
  const currentDateFormatted = formatLocaleDate(
    new Date().toISOString(),
    locale,
  );

  const handleChangeAnswer = (
    questionSlug: string,
    val: QuestionAnswerDraftValue,
  ) => {
    setDrafts((prev) => ({ ...prev, [questionSlug]: val }));
  };

  const handleStartWritingClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const textarea = contentTextareaRef.current;
    if (!textarea) return;
    textarea.scrollIntoView({ behavior: "smooth", block: "center" });
    textarea.focus({ preventScroll: true });
  };

  const persistSpecialDateDraft = () => {
    savePendingLetterDraft({
      source: "special_date",
      specialDateSlug: slug,
      recipientMode,
      content,
      recipientName,
      recipientEmail,
      senderName,
      scheduledAt: deliveryDate,
      horizonPreset: "custom",
      showCustomDate: true,
      stampId: selectedStampId,
      selectedPromptId,
      questionDrafts: drafts,
    });
  };

  const handleSignInToSend = () => {
    persistSpecialDateDraft();
    const nextPath = `/special-dates/${slug}`;
    setPostLoginRedirectCookie(nextPath);
    router.push(`/login?next=${encodeURIComponent(nextPath)}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);
    setSubmitError(null);

    const isToOther = recipientMode === "other";
    if (isToOther && !isAuthenticated) {
      handleSignInToSend();
      return;
    }

    const words = content.trim()
      ? content.trim().split(/\s+/).filter(Boolean)
      : [];
    if (
      words.some((w) => w.length > 45) ||
      words.length < 10 ||
      content.trim().length < 80
    ) {
      contentTextareaRef.current?.focus();
      return;
    }

    if (isToOther) {
      const normalizedRecipientEmail = recipientEmail.trim().toLowerCase();
      if (!normalizedRecipientEmail) return;
      if (
        user?.email &&
        normalizedRecipientEmail === user.email.trim().toLowerCase()
      ) {
        setSubmitError(t("recipient.composer.errors.recipientEmailSameAsSelf"));
        return;
      }
    } else {
      if (!email.trim()) return;
    }
    if (!deliveryDate || deliveryDate < minCustomDate) return;

    setIsSubmitting(true);

    const questionAnswers = buildQuestionAnswerSubmissions(
      specialDate.questions,
      effectiveDrafts,
    );

    try {
      const resolvedRecipientName = recipientName.trim();
      const createdLetter = await createCapsule({
        title: isToOther
          ? resolvedRecipientName
            ? `${specialDate.title} — ${resolvedRecipientName}`
            : specialDate.title
          : specialDate.title,
        content,
        email: isToOther ? user?.email || email.trim() : email,
        scheduledAt: deliveryDate,
        stampId: selectedStampId || undefined,
        stamp_slug: selectedStampId || undefined,
        ...(isToOther
          ? {
              recipientEmail: recipientEmail.trim().toLowerCase(),
              recipientName: resolvedRecipientName || undefined,
              senderName: senderName.trim() || undefined,
            }
          : {}),
        predictions: [],
        specialDateSlug: specialDate.slug,
        questionAnswers,
      });

      clearPendingLetterDraft();
      router.push(
        `/letters/success?id=${encodeURIComponent(createdLetter.id)}`,
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && isToOther) {
        persistSpecialDateDraft();
        const nextPath = `/special-dates/${slug}`;
        setPostLoginRedirectCookie(nextPath);
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : t("composer.errors.sealError"),
      );
      setIsSubmitting(false);
    }
  };

  const charCount = content.length;
  const contentWords = content.trim()
    ? content.trim().split(/\s+/).filter(Boolean)
    : [];
  const contentError = (() => {
    if (!content.trim()) {
      return t("composer.errors.contentRequired");
    }
    if (contentWords.some((w) => w.length > 45)) {
      return t("composer.errors.wordTooLong");
    }
    if (contentWords.length < 10) {
      return t("composer.errors.contentMinWords");
    }
    if (content.trim().length < 80) {
      return t("landing.minCharsError");
    }
    return null;
  })();
  const showContentError = Boolean(contentError) && hasAttemptedSubmit;
  const counterProgress = Math.min(100, (charCount / 80) * 100);
  const counterText =
    charCount === 0
      ? t("landing.counterEmpty")
      : charCount < 80
        ? t("landing.counterProgress", { remaining: 80 - charCount })
        : t("landing.counterReady", { count: charCount });

  const isToOther = recipientMode === "other";
  const displayRecipientName =
    recipientName.trim() || t("recipient.composer.surpriseDefaultName");
  const formattedDeliveryDate = deliveryDate
    ? formatLocaleDate(`${deliveryDate}T12:00:00`, locale)
    : formattedOccurrenceDate;

  return (
    <div className="space-y-20 max-w-6xl mx-auto -mt-4 font-ui animate-fade-in text-foreground">
      <div className="space-y-6 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-letter uppercase tracking-wider text-foreground-muted hover:text-wax transition-colors"
        >
          <ArrowLeft size={13} />
          <span>{t("specialDates.backToHome")}</span>
        </Link>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Special Date Hero */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-4">
              <div
                className={cn(
                  "w-full h-36 sm:h-40 rounded-sm border flex items-center justify-center relative overflow-hidden",
                  getIllustrationBackdropClass(specialDate.slug),
                )}
              >
                <SpecialDateIllustration
                  iconSvg={specialDate.iconSvg}
                  className="w-24 h-24"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="postmark-stamp text-[10px] py-0.5 px-2.5">
                  {formattedOccurrenceDate}
                </span>
                <span className="text-[10px] font-letter uppercase tracking-wider text-foreground-muted">
                  {t(`specialDates.categories.${specialDate.category}`)}
                </span>
              </div>

              <h1 className="font-serif-editorial text-[2rem] sm:text-5xl font-normal text-foreground leading-[1.1] tracking-tight">
                {specialDate.title}
              </h1>

              <p className="font-serif-editorial italic text-lg sm:text-xl text-foreground-muted leading-snug">
                {specialDate.description}
              </p>
            </div>

            <a
              href="#special-date-letter-content"
              onClick={handleStartWritingClick}
              className="lg:hidden w-full bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-6 py-3 text-xs font-semibold tracking-widest uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs min-h-[48px] transition-colors"
            >
              {t("specialDates.landingHeroCta")}
            </a>

            <div className="paper-sheet rounded-xs border border-crease border-l-4 border-l-wax p-4 sm:p-5 space-y-2.5">
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-semibold text-foreground leading-snug">
                {t("specialDates.landingGuideTitle")}
              </h2>
              <p className="text-xs font-letter text-foreground-muted leading-relaxed">
                {t("specialDates.landingGuideDesc")}
              </p>
              <p className="text-[11px] font-letter uppercase tracking-wider font-semibold text-wax pt-1">
                {t("specialDates.includedQuestions", {
                  count: specialDate.questions.length,
                })}
              </p>
            </div>

            <ul className="hidden sm:block space-y-2.5 border-t border-crease pt-4 text-xs font-letter text-foreground-muted leading-relaxed">
              <li>
                <span className="font-semibold uppercase tracking-wider text-foreground">
                  {t("landing.trustPrivate")}.
                </span>{" "}
                {t("landing.trustPrivateDesc")}
              </li>
              <li>
                <span className="font-semibold uppercase tracking-wider text-foreground">
                  {t("landing.trustSchedule")}.
                </span>{" "}
                {t("landing.trustScheduleDesc")}
              </li>
            </ul>
          </div>

          {/* Right Column: Special Date Letter Composer */}
          <div className="lg:col-span-7 paper-sheet rounded-xs p-4 sm:p-8 space-y-6 border border-crease">
            <div className="flex items-start justify-between border-b border-crease pb-4 gap-4">
              <div>
                <h2 className="font-serif-editorial text-2xl text-foreground font-semibold">
                  {t("specialDates.landingComposerTitle", {
                    title: specialDate.title,
                  })}
                </h2>
                <span
                  suppressHydrationWarning
                  className="postmark-stamp text-xs py-0.5 px-2.5 inline-block mt-2"
                >
                  {currentDateFormatted}
                </span>
                {!selectedStampId && (
                  <p className="mt-2 max-w-[24ch] text-[11px] font-letter text-foreground-muted leading-snug">
                    {t("landing.stampHint")}
                  </p>
                )}
              </div>

              <div className="shrink-0 flex flex-col items-center">
                {selectedStampId ? (
                  <div className="flex flex-col items-center">
                    <Stamp
                      slug={selectedStampId}
                      svgContent={
                        currentStamp?.svg_content || currentStamp?.svgContent
                      }
                      name={currentStamp?.name}
                      categorySlug={
                        currentStamp?.category_slug ||
                        currentStamp?.categorySlug
                      }
                      size="md"
                      interactive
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

            <form onSubmit={handleSubmit} className="space-y-6">
              {submitError && (
                <div className="paper-sheet rounded-xs p-4 border border-wax/40 bg-wax/5 text-foreground font-letter text-xs flex items-center gap-2 shadow-xs">
                  <AlertCircle size={15} className="text-wax shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-crease pb-4">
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
                    onClick={() => {
                      setRecipientMode("self");
                      setSubmitError(null);
                    }}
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
                    onClick={() => {
                      setRecipientMode("other");
                      setSubmitError(null);
                    }}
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

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="special-date-letter-content"
                    className="text-xs font-letter font-semibold text-foreground uppercase tracking-wider block"
                  >
                    {t("landing.yourLetter")}
                  </label>
                  {inspirations.length > 0 && (
                    <button
                      type="button"
                      disabled={isLoadingInspirations}
                      onClick={() => {
                        const nextPrompt =
                          getRandomInspiration(selectedPromptId);
                        if (!nextPrompt) return;
                        setSelectedPromptId(nextPrompt.slug);
                        requestAnimationFrame(() => {
                          contentTextareaRef.current?.focus();
                        });
                      }}
                      aria-label={t("inspireMe.buttonAria")}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs border border-crease bg-manila/50 hover:border-wax hover:bg-manila text-foreground font-letter text-[11px] font-semibold tracking-wider transition-colors cursor-pointer"
                    >
                      <Sparkles size={13} className="text-wax shrink-0" />
                      <span>{t("inspireMe.buttonLabel")}</span>
                    </button>
                  )}
                </div>
                {selectedPrompt && (
                  <InspirationPromptLabel
                    promptText={selectedPrompt.text}
                    onRemove={() => setSelectedPromptId(null)}
                  />
                )}
                <textarea
                  id="special-date-letter-content"
                  ref={contentTextareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={
                    selectedPrompt
                      ? ""
                      : isToOther
                        ? t("recipient.composer.contentPlaceholder")
                        : specialDate.letterPlaceholder
                  }
                  rows={7}
                  maxLength={2000}
                  required
                  aria-invalid={showContentError}
                  aria-describedby={
                    showContentError
                      ? "special-date-content-error special-date-content-counter"
                      : "special-date-content-counter"
                  }
                  className={cn(
                    "w-full p-4 sm:p-5 border rounded-xs font-letter text-base sm:text-sm leading-loose text-foreground placeholder:text-foreground-muted focus:outline-none transition-all shadow-inner bg-transparent",
                    showContentError
                      ? "border-wax bg-wax/5 focus:border-wax"
                      : "border-crease focus:border-wax",
                  )}
                />
                <div className="h-0.5 w-full bg-crease/60" aria-hidden="true">
                  <div
                    className="h-full bg-ink transition-[width] duration-200"
                    style={{ width: `${counterProgress}%` }}
                  />
                </div>
                <div className="flex justify-between items-start gap-3 text-[11px] font-letter text-foreground-muted pt-1">
                  <span className="italic">
                    {isToOther
                      ? t("recipient.composer.contentPrivacyNote", {
                          name: displayRecipientName,
                        })
                      : t("landing.onlyYouCanSee")}
                  </span>
                  <span
                    id="special-date-content-counter"
                    className={cn(
                      "text-right transition-colors",
                      charCount >= 80
                        ? "text-ink font-semibold"
                        : "text-foreground-muted",
                    )}
                  >
                    {counterText}
                  </span>
                </div>
                {showContentError && (
                  <p
                    id="special-date-content-error"
                    className="text-[11px] font-letter text-wax pt-0.5 animate-fade-in"
                    aria-live="polite"
                  >
                    {contentError}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <label
                  htmlFor="special-date-delivery-date"
                  className="text-xs font-letter font-semibold text-foreground uppercase tracking-wider block"
                >
                  {t("landing.whenToReceive")}
                </label>
                <div className="archival-folder rounded-xs p-3 border border-crease">
                  <ArchivalDatePicker
                    id="special-date-delivery-date"
                    value={deliveryDate}
                    onChange={setCustomDeliveryDate}
                    min={minCustomDate}
                    locale={locale}
                    placeholder={t("landing.chooseSpecificDate")}
                  />
                </div>
              </div>

              <div className="border-t border-crease pt-5">
                <SpecialDateQuestionComposer
                  specialDate={specialDate}
                  questions={specialDate.questions}
                  drafts={effectiveDrafts}
                  onChangeAnswer={handleChangeAnswer}
                />
              </div>

              <div className="border-t border-crease pt-5 space-y-4">
                {isToOther ? (
                  <div className="archival-folder rounded-xs border border-manila-border p-4 space-y-3.5 animate-fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="special-date-recipient-name"
                            className="text-[11px] font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                          >
                            {t("recipient.composer.recipientNameLabel")}
                          </label>
                          <span className="text-[10px] font-letter text-foreground-muted">
                            {recipientName.length} / 50
                          </span>
                        </div>
                        <input
                          id="special-date-recipient-name"
                          type="text"
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder={t(
                            "recipient.composer.recipientNamePlaceholder",
                          )}
                          maxLength={50}
                          data-ph-no-capture="true"
                          className="w-full paper-sheet border border-crease rounded-xs px-3 py-2.5 min-h-[44px] text-base sm:text-xs font-letter text-foreground placeholder:text-foreground-muted/50 focus:border-wax focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="special-date-sender-name"
                            className="text-[11px] font-letter uppercase tracking-wider font-semibold text-foreground-muted block"
                          >
                            {t("recipient.composer.senderNameLabel")}
                          </label>
                          <span className="text-[10px] font-letter text-foreground-muted">
                            {senderName.length} / 50
                          </span>
                        </div>
                        <input
                          id="special-date-sender-name"
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder={t(
                            "recipient.composer.senderNamePlaceholder",
                          )}
                          maxLength={50}
                          data-ph-no-capture="true"
                          className="w-full paper-sheet border border-crease rounded-xs px-3 py-2.5 min-h-[44px] text-base sm:text-xs font-letter text-foreground placeholder:text-foreground-muted/50 focus:border-wax focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="special-date-recipient-email"
                        className="text-xs font-letter font-semibold text-foreground uppercase tracking-wider block"
                      >
                        {t("recipient.composer.recipientEmailLabel")} *
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          id="special-date-recipient-email"
                          type="email"
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder={t(
                            "recipient.composer.recipientEmailPlaceholder",
                          )}
                          maxLength={254}
                          required
                          data-ph-no-capture="true"
                          className="w-full paper-sheet rounded-xs px-3.5 py-2.5 text-base sm:text-xs font-letter text-foreground border border-crease placeholder:text-foreground-muted focus:border-wax focus:outline-none min-h-[44px]"
                          autoComplete="email"
                          inputMode="email"
                        />
                        <button
                          type={isAuthenticated ? "submit" : "button"}
                          disabled={isSubmitting}
                          onClick={
                            isAuthenticated ? undefined : handleSignInToSend
                          }
                          className={cn(
                            "bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-6 py-3 text-xs font-semibold tracking-widest uppercase font-letter inline-flex items-center justify-center gap-2 border-none shadow-xs shrink-0 min-h-[44px] cursor-pointer transition-colors",
                            isSubmitting && "opacity-60 cursor-not-allowed",
                          )}
                        >
                          <span>
                            {isSubmitting
                              ? t("landing.sealing")
                              : !isAuthenticated
                                ? t("header.signIn")
                                : recipientName.trim()
                                  ? t("recipient.composer.submitButton", {
                                      name: recipientName.trim(),
                                    })
                                  : t("recipient.composer.submitButtonGeneric")}
                          </span>
                          <Mail size={15} />
                        </button>
                      </div>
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
                        <p className="text-[11px] text-foreground-muted/85 pt-0.5">
                          {t("recipient.composer.landingAuthNote")}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <label
                      htmlFor="special-date-email"
                      className="text-xs font-letter font-semibold text-foreground uppercase tracking-wider block"
                    >
                      {t("landing.whereDeliverEmail")}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="special-date-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t("landing.emailPlaceholder")}
                        required
                        className="w-full paper-sheet rounded-xs px-3.5 py-2.5 text-base sm:text-xs font-letter text-foreground border border-crease placeholder:text-foreground-muted focus:border-wax focus:outline-none min-h-[44px]"
                        autoComplete="email"
                        inputMode="email"
                      />
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className={cn(
                          "bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-6 py-3 text-xs font-semibold tracking-widest uppercase font-letter inline-flex items-center justify-center gap-2 border-none shadow-xs shrink-0 min-h-[44px] cursor-pointer transition-colors",
                          isSubmitting && "opacity-60 cursor-not-allowed",
                        )}
                      >
                        <span>
                          {isSubmitting
                            ? t("landing.sealing")
                            : t("landing.sealAndSend")}
                        </span>
                        <Mail size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <p className="flex items-center gap-2.5 text-[11px] font-letter text-foreground-muted">
                <span className="postmark-stamp text-[10px] py-0.5 px-2 inline-block">
                  {t("landing.freeBadge")}
                </span>
                <span>{t("landing.freeNote")}</span>
              </p>

              <div className="flex items-center justify-center gap-2 text-[11px] font-letter text-foreground-muted pt-2 border-t border-crease">
                <ShieldCheck size={14} className="text-ink" />
                <span>{t("landing.privateAndEncrypted")}</span>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* Explore Other Special Dates */}
      {otherSpecialDates.length > 0 && (
        <section className="space-y-6 border-t border-crease pt-12">
          <div className="text-center space-y-1.5 max-w-lg mx-auto">
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-foreground">
              {t("specialDates.otherDatesTitle")}
            </h2>
            <p className="text-xs font-letter text-foreground-muted leading-relaxed">
              {t("specialDates.otherDatesSubtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {otherSpecialDates.map((item) => (
              <SpecialDateCard
                key={item.slug}
                specialDate={item}
                className="min-w-0"
              />
            ))}
          </div>
        </section>
      )}

      <section
        aria-label={t("common.appName")}
        className="max-w-5xl mx-auto px-4 border-t border-crease pt-8 text-center space-y-3"
      >
        <div className="flex items-center justify-center gap-1.5 text-xl font-serif-editorial text-foreground select-none font-semibold">
          <span>TimeEcho</span>
        </div>
        <p className="text-xs font-letter text-foreground-muted leading-relaxed">
          {t("footer.sentWithHope")}
        </p>
      </section>

      {isSubmitting && (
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
        selectedStampId={selectedStampId || undefined}
        onSelectStamp={(id) => setSelectedStampId(id || null)}
      />
    </div>
  );
}
