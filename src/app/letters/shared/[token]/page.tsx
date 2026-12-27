"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { celebrate } from "@/lib/confetti";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { SharedLetter } from "@/types/timeecho";
import { formatLocaleDate } from "@/lib/utils";
import { LetterStamp } from "@/components/stamps";
import { SpecialDateAnswersDisplay } from "@/features/special-dates";
import {
  Unlock,
  Mail,
  PenTool,
  ArrowLeft,
  ShieldCheck,
  Inbox,
} from "lucide-react";

export interface SharedLetterPageProps {
  params: Promise<{ token: string }>;
}

export default function SharedLetterPage({ params }: SharedLetterPageProps) {
  const { token } = use(params);
  const { getSharedByToken, openSharedByToken, locale, t } = useTimeEcho();

  const [letter, setLetter] = useState<SharedLetter | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpening, setIsOpening] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const result = await getSharedByToken(token);
        if (isMounted) {
          setLetter(result);
        }
      } catch {
        if (isMounted) {
          setLetter(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [token, getSharedByToken]);

  const handleBreakSeal = async () => {
    if (isOpening) return;
    setIsOpening(true);
    try {
      try {
        celebrate("reality-submitted");
      } catch {}
      const opened = await openSharedByToken(token);
      setLetter(opened);
    } finally {
      setIsOpening(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center font-letter text-xs text-foreground-muted animate-pulse">
        {t("reveal.loadingDocket")}
      </div>
    );
  }

  if (!letter) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 font-ui animate-fade-in text-foreground">
        <div className="paper-sheet rounded-xs border border-crease p-8 sm:p-12 text-center space-y-6 shadow-xs">
          <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center bg-manila border border-crease text-foreground-muted">
            <Mail size={28} />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-foreground">
              {t("recipient.shared.notFoundTitle")}
            </h1>
            <p className="text-xs font-letter text-foreground-muted max-w-sm mx-auto leading-relaxed">
              {t("recipient.shared.notFoundDesc")}
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/"
              className="border border-crease text-foreground hover:bg-manila/60 rounded-xs px-5 min-h-[44px] text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ArrowLeft size={14} />
              <span>{t("recipient.shared.backHome")}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const formattedCreated = formatLocaleDate(letter.createdAt, locale);
  const formattedDelivered = formatLocaleDate(
    letter.deliveredAt || letter.scheduledAt,
    locale,
  );
  const senderDisplayName =
    letter.senderName?.trim() || t("recipient.anonymous");
  const recipientDisplayName = letter.recipientName?.trim() || "";

  if (!letter.isWaxBroken || !letter.content) {
    return (
      <div className="max-w-xl mx-auto py-10 px-4 font-ui animate-fade-in text-foreground">
        <div className="paper-sheet rounded-xs border border-crease p-8 sm:p-12 text-center space-y-7 shadow-xs">
          <div className="space-y-2">
            <span className="postmark-stamp text-[10px] py-0.5 px-2.5 inline-block">
              {t("recipient.shared.eyebrow")}
            </span>
            <p className="font-letter text-[11px] text-foreground-muted tracking-wider">
              № {letter.docketNumber}
            </p>
          </div>

          <div className="flex items-center justify-center py-2 select-none">
            <button
              type="button"
              onClick={handleBreakSeal}
              disabled={isOpening}
              aria-label={t("recipient.shared.breakSealCta")}
              className="wax-seal w-24 h-24 rounded-full flex items-center justify-center text-on-wax shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            >
              <Unlock size={34} />
            </button>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-serif-editorial text-3xl font-semibold text-foreground leading-tight">
              {t("recipient.shared.sealedTitle", {
                sender: senderDisplayName,
              })}
            </h1>
            <p className="text-xs font-letter text-foreground-muted max-w-md mx-auto leading-relaxed">
              {t("recipient.shared.sealedSubtitle", {
                createdDate: formattedCreated,
                deliveredDate: formattedDelivered,
              })}
            </p>
            <p className="text-[11px] font-letter text-foreground-muted italic">
              {t("recipient.shared.sealedHint")}
            </p>
          </div>

          <div className="pt-4 border-t border-crease flex justify-center">
            <button
              type="button"
              onClick={handleBreakSeal}
              disabled={isOpening}
              className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-6 min-h-[46px] text-xs font-semibold uppercase tracking-widest font-letter inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
            >
              <Unlock size={15} />
              <span>
                {isOpening
                  ? t("recipient.detail.openingLetter")
                  : t("recipient.shared.breakSealCta")}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6 font-ui animate-fade-in text-foreground">
      <article className="paper-sheet rounded-xs border border-crease p-6 sm:p-10 space-y-6 shadow-xs">
        <div className="flex items-start justify-between gap-4 border-b border-crease pb-5">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="postmark-stamp text-[10px] py-0.5 px-2.5 inline-flex items-center gap-1">
                <Inbox size={11} />
                <span>{t("recipient.shared.openedEyebrow")}</span>
              </span>
              <span className="font-letter text-xs text-foreground-muted">
                № {letter.docketNumber}
              </span>
            </div>

            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-foreground leading-tight break-words">
              {letter.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-letter text-foreground-muted">
              <span>
                {t("recipient.detail.fromLine", { sender: senderDisplayName })}
              </span>
              {recipientDisplayName && (
                <span>
                  {t("recipient.detail.toLine", {
                    recipient: recipientDisplayName,
                  })}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-letter text-foreground-muted">
              <span>
                {t("recipient.shared.writtenOn", { date: formattedCreated })}
              </span>
              <span>
                {t("recipient.shared.deliveredOn", {
                  date: formattedDelivered,
                })}
              </span>
            </div>
          </div>

          {(letter.stamp || letter.stampId) && (
            <div className="shrink-0">
              <LetterStamp
                stamp={letter.stamp}
                stampId={letter.stampId}
                size="md"
                hasPostmark
                postmarkVariant="combo"
                postmarkDate={formattedDelivered}
                rotation={2}
              />
            </div>
          )}
        </div>

        <div
          data-ph-no-capture="true"
          className="font-letter text-sm sm:text-base leading-loose text-foreground whitespace-pre-wrap break-words select-text"
        >
          {letter.content}
        </div>
      </article>

      {letter.questionAnswers && letter.questionAnswers.length > 0 && (
        <SpecialDateAnswersDisplay
          specialDate={letter.specialDate ?? null}
          questionAnswers={letter.questionAnswers}
        />
      )}

      <div className="archival-folder rounded-xs border border-manila-border p-6 space-y-4 font-letter">
        <div className="flex items-start gap-3">
          <ShieldCheck size={20} className="text-wax shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-serif-editorial text-lg font-semibold text-foreground">
              {t("recipient.shared.vaultCtaTitle")}
            </h2>
            <p className="text-xs text-foreground-muted leading-relaxed">
              {t("recipient.shared.vaultCtaDesc", {
                sender: senderDisplayName,
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/login"
            className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-5 min-h-[44px] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
          >
            <Mail size={14} />
            <span>{t("recipient.shared.vaultCtaSignIn")}</span>
          </Link>
          <Link
            href="/letters/new?recipient=other"
            className="border border-crease text-foreground hover:bg-manila/60 rounded-xs px-5 min-h-[44px] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <PenTool size={14} />
            <span>{t("recipient.shared.vaultCtaWriteBack")}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
