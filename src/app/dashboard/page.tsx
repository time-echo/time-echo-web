"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { useAuth } from "@/lib/context/AuthContext";
import { DashboardSkeleton, TimelineSkeleton } from "@/components/skeletons";
import {
  Calendar,
  Plus,
  Mail,
  Lock,
  Unlock,
  Archive,
  Eye,
  RotateCcw,
  Trash2,
  User,
  Send,
  Inbox,
} from "lucide-react";
import { cn, formatLocaleDate } from "@/lib/utils";

type VaultTab = "self" | "sent" | "received";

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isTimeline = searchParams.get("timeline") === "true";

  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const {
    capsules,
    selfCapsules,
    sentCapsules,
    receivedCapsules,
    isLoading,
    archiveCapsule,
    restoreCapsule,
    deleteCapsule,
    locale,
    t,
  } = useTimeEcho();

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const [currentTime] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState<VaultTab>("self");

  if (isLoading && capsules.length === 0) {
    return isTimeline ? <TimelineSkeleton /> : <DashboardSkeleton />;
  }

  const isLetterArchived = (c: (typeof capsules)[number]) =>
    c.viewerRole === "recipient"
      ? Boolean(c.recipientArchivedAt)
      : c.status === "archived";

  const unopenedReceivedCount = receivedCapsules.filter(
    (c) => !c.recipientArchivedAt && !c.openedAt && !c.isWaxBroken,
  ).length;

  const scopedCapsules =
    activeTab === "self"
      ? selfCapsules
      : activeTab === "sent"
        ? sentCapsules
        : receivedCapsules;

  const activeCapsules = scopedCapsules.filter((c) => !isLetterArchived(c));
  const archivedCapsules = scopedCapsules.filter((c) => isLetterArchived(c));
  const timelineActiveCapsules = selfCapsules.filter(
    (c) => c.status !== "archived",
  );

  const deliveredCapsules = activeCapsules.filter(
    (c) =>
      c.status === "delivered" || c.status === "opened" || Boolean(c.openedAt),
  );
  const scheduledCapsules = activeCapsules.filter(
    (c) => c.status === "pending" || c.status === "queued",
  );

  const getDaysLeft = (targetIso: string) => {
    const diff = new Date(targetIso).getTime() - currentTime;
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const formatDate = (iso: string) => {
    return formatLocaleDate(iso, locale);
  };

  if (isTimeline) {
    return (
      <div className="space-y-8 max-w-4xl mx-auto py-4 font-ui animate-fade-in text-foreground">
        <div className="border-b border-crease pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="font-serif-editorial text-3xl font-semibold text-foreground tracking-tight">
              {t("dashboard.timelineTitle")}
            </h1>
            <p className="text-xs font-letter text-foreground-muted tracking-wider">
              {t("dashboard.timelineDesc")}
            </p>
          </div>
          <div className="flex gap-3 shrink-0 items-center">
            <Link
              href="/dashboard"
              className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs text-xs font-medium uppercase tracking-wider px-4 min-h-[44px] font-letter inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax cursor-pointer"
            >
              <Mail size={15} />
              <span>{t("dashboard.myLetters")}</span>
            </Link>
            <Link
              href="/letters/new"
              className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-5 min-h-[44px] text-xs font-medium border-none cursor-pointer tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
            >
              <Plus size={15} />
              <span>{t("dashboard.writeLetter")}</span>
            </Link>
          </div>
        </div>

        {timelineActiveCapsules.length > 0 ? (
          <div className="relative border-l-2 border-crease pl-6 sm:pl-8 ml-3 sm:ml-5 space-y-8 select-none">
            {timelineActiveCapsules.map((letter) => {
              const daysLeft = getDaysLeft(letter.scheduledAt);
              const isDelivered =
                letter.status === "delivered" || letter.status === "opened";
              const isSpecialDateLetter = Boolean(letter.specialDate);
              const hasRevealedReality =
                letter.status === "opened" || letter.isWaxBroken;

              return (
                <div key={letter.id} className="relative">
                  <div
                    className={cn(
                      "absolute -left-[31px] sm:-left-[39px] top-4 w-4 h-4 rounded-full border-2 border-parchment shadow-xs",
                      isDelivered
                        ? isSpecialDateLetter || hasRevealedReality
                          ? "bg-ink"
                          : "bg-amber-600"
                        : "bg-wax",
                    )}
                  />

                  <div className="paper-sheet rounded-xs p-5 sm:p-7 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-crease pb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-letter text-xs text-foreground-muted font-semibold tracking-wider">
                          № TE-
                          {letter.docketNumber ||
                            letter.id.slice(0, 5).toUpperCase()}
                        </span>
                        <span className="postmark-stamp text-[11px] py-0.5 px-2">
                          {isDelivered ? (
                            <span className="inline-flex items-center gap-1">
                              <Unlock size={13} />
                              <span>
                                {isSpecialDateLetter
                                  ? t("common.delivered")
                                  : hasRevealedReality
                                    ? t("dashboard.revealedCompared")
                                    : t("dashboard.pendingRevelation")}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <Lock size={13} />
                              <span>{t("dashboard.sealedCapsule")}</span>
                            </span>
                          )}
                        </span>
                      </div>
                      <span className="font-letter text-xs text-foreground-muted inline-flex items-center gap-1.5">
                        <Calendar size={13} />
                        <span>
                          {t("dashboard.createdOn")}{" "}
                          {formatDate(letter.createdAt)}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-serif-editorial text-xl font-semibold text-foreground break-words min-w-0">
                        {letter.title}
                      </h2>
                      <p className="font-letter text-xs text-foreground-muted">
                        {isDelivered
                          ? `${t("dashboard.deliveredOn")} ${formatDate(letter.scheduledAt)}`
                          : `${t("dashboard.willOpenOn")} ${formatDate(letter.scheduledAt)}`}
                      </p>
                    </div>

                    {isDelivered ? (
                      <>
                        <p className="font-letter text-sm text-foreground/85 leading-relaxed pl-4 border-l-2 border-ink/30 italic">
                          &ldquo;{letter.content}&rdquo;
                        </p>

                        <div className="archival-folder rounded-xs p-4 text-xs font-letter space-y-2 text-foreground/80">
                          {letter.emotionalSnapshot && (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                              <span className="font-semibold text-foreground uppercase text-xs tracking-wider">
                                {t("dashboard.emotionalEvolutionLabel")}
                              </span>
                              <span>
                                {t("dashboard.happinessLabel")}{" "}
                                <strong>
                                  {letter.emotionalSnapshot.happinessLevel}
                                </strong>
                              </span>
                              <span>
                                {t("dashboard.anxietyLabel")}{" "}
                                <strong>
                                  {letter.emotionalSnapshot.anxietyLevel}
                                </strong>
                              </span>
                            </div>
                          )}

                          {letter.predictions &&
                            letter.predictions.length > 0 && (
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-manila-border pt-2">
                                <span className="font-semibold text-foreground uppercase text-xs tracking-wider">
                                  {t("dashboard.predictionsLabel")}
                                </span>
                                <span>
                                  {t("dashboard.sealedPredictionsCount", {
                                    count: letter.predictions.length,
                                  })}
                                </span>
                              </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => archiveCapsule(letter.id)}
                            className="border border-crease text-foreground-muted hover:text-ink hover:border-ink/40 hover:bg-manila/40 rounded-xs px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer bg-transparent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                            title={t("dashboard.archiveLetter")}
                          >
                            <Archive size={14} />
                            <span>{t("dashboard.archive")}</span>
                          </button>

                          {isSpecialDateLetter ? (
                            <Link
                              href={`/letters/${letter.id}`}
                              className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs px-4 py-1.5 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                            >
                              <Eye size={14} />
                              <span>{t("dashboard.readLetter")}</span>
                            </Link>
                          ) : hasRevealedReality ? (
                            <Link
                              href={`/letters/${letter.id}`}
                              className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs px-4 py-1.5 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                            >
                              <Eye size={14} />
                              <span>{t("dashboard.viewFullComparison")}</span>
                            </Link>
                          ) : (
                            <Link
                              href={`/letters/${letter.id}`}
                              className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-5 py-2 text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 min-h-[44px] shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                            >
                              <Unlock size={14} />
                              <span>{t("dashboard.completeComparison")}</span>
                            </Link>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="archival-folder rounded-xs p-4 text-xs font-letter flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-foreground/80">
                        <div className="space-y-1">
                          <p className="font-semibold uppercase tracking-wider text-xs text-foreground">
                            {t("dashboard.timeCapsuleSealed")}
                          </p>
                          <p className="text-foreground-muted">
                            {t("dashboard.timeCapsuleSealedDesc", {
                              days: daysLeft,
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 self-start sm:self-center">
                          <Link
                            href={`/letters/${letter.id}`}
                            className="postmark-stamp text-[11px] px-3.5 min-h-[44px] inline-flex items-center justify-center font-letter hover:border-ink/60 hover:bg-manila/40 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                          >
                            <span>
                              {t("dashboard.opensInDays", { days: daysLeft })}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => archiveCapsule(letter.id)}
                            className="border border-crease text-foreground-muted hover:text-ink hover:border-ink/40 hover:bg-manila/40 rounded-xs px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer bg-transparent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                            title={t("dashboard.archiveLetter")}
                          >
                            <Archive size={14} />
                            <span>{t("dashboard.archive")}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="paper-sheet rounded-xs p-12 text-center max-w-lg mx-auto space-y-5">
            <div className="text-ink flex justify-center">
              <Mail size={40} />
            </div>
            <h2 className="font-serif-editorial text-2xl font-semibold text-foreground">
              {t("dashboard.emptyTimelineTitle")}
            </h2>
            <p className="text-xs font-letter text-foreground-muted leading-relaxed max-w-sm mx-auto">
              {t("dashboard.emptyTimelineDesc")}
            </p>
            <Link
              href="/letters/new"
              className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-6 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
            >
              <Plus size={15} />
              <span>{t("dashboard.startWriting")}</span>
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-4 font-ui animate-fade-in text-foreground">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-crease pb-6">
        <div className="space-y-1">
          <h1 className="font-serif-editorial text-3xl font-semibold text-foreground tracking-tight">
            {t("dashboard.myLetters")}
          </h1>
          <p className="text-xs font-letter text-foreground-muted tracking-wider">
            {t("dashboard.lettersSubtitle")}
          </p>
        </div>
        <div className="flex gap-3 shrink-0 items-center">
          <Link
            href="/dashboard?timeline=true"
            className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs text-xs font-medium uppercase tracking-wider px-4 min-h-[44px] font-letter inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax cursor-pointer"
          >
            <Calendar size={15} />
            <span>{t("dashboard.viewTimeline")}</span>
          </Link>
          <Link
            href="/letters/new"
            className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
          >
            <Plus size={15} />
            <span>{t("dashboard.writeLetter")}</span>
          </Link>
        </div>
      </div>

      <div
        role="tablist"
        aria-label={t("dashboard.myLetters")}
        className="flex flex-wrap gap-2 border-b border-crease pb-4"
      >
        {(
          [
            {
              id: "self" as VaultTab,
              label: t("recipient.dashboard.tabSelf"),
              count: selfCapsules.filter((c) => !isLetterArchived(c)).length,
              icon: User,
            },
            {
              id: "sent" as VaultTab,
              label: t("recipient.dashboard.tabSent"),
              count: sentCapsules.filter((c) => !isLetterArchived(c)).length,
              icon: Send,
            },
            {
              id: "received" as VaultTab,
              label: t("recipient.dashboard.tabReceived"),
              count: receivedCapsules.filter((c) => !isLetterArchived(c))
                .length,
              badge: unopenedReceivedCount,
              icon: Inbox,
            },
          ] as Array<{
            id: VaultTab;
            label: string;
            count: number;
            badge?: number;
            icon: typeof User;
          }>
        ).map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xs border text-xs font-letter font-semibold uppercase tracking-wider transition-all cursor-pointer",
                isSelected
                  ? "border-wax bg-wax text-on-wax shadow-2xs"
                  : "border-crease bg-transparent text-foreground-muted hover:text-foreground hover:bg-manila/50",
              )}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              <span
                className={cn(
                  "px-1.5 py-0.5 rounded-xs text-[10px] font-mono",
                  isSelected
                    ? "bg-on-wax/20 text-on-wax"
                    : "bg-manila text-foreground-muted",
                )}
              >
                {tab.count}
              </span>
              {tab.badge && tab.badge > 0 ? (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider",
                    isSelected ? "bg-on-wax text-wax" : "bg-wax text-on-wax",
                  )}
                >
                  {tab.badge} {t("recipient.dashboard.unopenedBadge")}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="paper-sheet rounded-xs p-5 space-y-1 border border-crease">
          <span className="text-xs font-semibold text-foreground-muted uppercase tracking-widest block font-letter">
            {t("dashboard.totalCapsules")}
          </span>
          <span className="font-serif-editorial text-3xl font-semibold text-foreground block">
            {scopedCapsules.length}
          </span>
          <span className="text-[11px] font-letter text-foreground-muted pt-1 block">
            {t("dashboard.messagesToFuture")}
          </span>
        </div>

        <div className="paper-sheet rounded-xs p-5 space-y-1 border border-crease">
          <span className="text-xs font-semibold text-foreground-muted uppercase tracking-widest block font-letter">
            {t("dashboard.openedCountLabel")}
          </span>
          <span className="font-serif-editorial text-3xl font-semibold text-ink block">
            {deliveredCapsules.length}
          </span>
          <span className="text-[11px] font-letter text-foreground-muted pt-1 block">
            {t("dashboard.readyToCompare")}
          </span>
        </div>

        <div className="paper-sheet rounded-xs p-5 space-y-1 border border-crease">
          <span className="text-xs font-semibold text-foreground-muted uppercase tracking-widest block font-letter">
            {t("dashboard.sealedInTime")}
          </span>
          <span className="font-serif-editorial text-3xl font-semibold text-wax block">
            {scheduledCapsules.length}
          </span>
          <span className="text-[11px] font-letter text-foreground-muted pt-1 block">
            {t("dashboard.inTransit")}
          </span>
        </div>
      </div>

      {activeCapsules.length > 0 ? (
        <div className="space-y-5">
          {activeCapsules.map((letter) => {
            const daysLeft = getDaysLeft(letter.scheduledAt);
            const isDelivered =
              letter.status === "delivered" || letter.status === "opened";
            const isSpecialDateLetter = Boolean(letter.specialDate);
            const hasRevealedReality =
              letter.status === "opened" || letter.isWaxBroken;
            const isSentToOther =
              Boolean(letter.isRecipientLetter) &&
              letter.viewerRole !== "recipient";
            const isReceivedFromOther =
              Boolean(letter.isRecipientLetter) &&
              letter.viewerRole === "recipient";
            const isUnopenedReceived =
              isReceivedFromOther && !letter.openedAt && !letter.isWaxBroken;
            const recipientLabel =
              letter.recipientName?.trim() ||
              letter.recipientEmail ||
              t("recipient.someoneSpecial");
            const senderLabel =
              letter.senderName?.trim() || t("recipient.anonymous");

            return (
              <div
                key={letter.id}
                className="paper-sheet rounded-xs p-6 sm:p-7 space-y-4 border border-crease"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-crease pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-letter text-xs text-foreground-muted font-semibold tracking-wider">
                      № TE-
                      {letter.docketNumber ||
                        letter.id.slice(0, 5).toUpperCase()}
                    </span>
                    <span className="postmark-stamp text-[11px] py-0.5 px-2">
                      {isDelivered ? (
                        <span className="inline-flex items-center gap-1">
                          <Unlock size={13} />
                          <span>
                            {isSentToOther
                              ? t("recipient.dashboard.deliveredToRecipient", {
                                  name: recipientLabel,
                                })
                              : isUnopenedReceived
                                ? t("recipient.dashboard.unopenedBadge")
                                : isSpecialDateLetter
                                  ? t("common.delivered")
                                  : hasRevealedReality
                                    ? t("dashboard.revealedCompared")
                                    : t("dashboard.pendingRevelation")}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Lock size={13} />
                          <span>
                            {isSentToOther
                              ? t("recipient.dashboard.scheduledForRecipient", {
                                  name: recipientLabel,
                                })
                              : t("dashboard.inTransitToFuture")}
                          </span>
                        </span>
                      )}
                    </span>
                    {isSentToOther && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border border-manila-border bg-manila/60 font-letter text-[11px] text-foreground">
                        <Send size={11} className="text-wax" />
                        <span className="text-foreground-muted">
                          {t("recipient.dashboard.toPrefix")}
                        </span>
                        <strong className="font-semibold">
                          {recipientLabel}
                        </strong>
                      </span>
                    )}
                    {isReceivedFromOther && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border border-manila-border bg-manila/60 font-letter text-[11px] text-foreground">
                        <Inbox size={11} className="text-wax" />
                        <span className="text-foreground-muted">
                          {t("recipient.dashboard.fromPrefix")}
                        </span>
                        <strong className="font-semibold">{senderLabel}</strong>
                      </span>
                    )}
                  </div>
                  <span className="font-letter text-xs text-foreground-muted inline-flex items-center gap-1.5">
                    <Calendar size={13} />
                    <span>
                      {t("dashboard.createdOn")} {formatDate(letter.createdAt)}
                    </span>
                  </span>
                </div>

                <div className="space-y-1">
                  <h2 className="font-serif-editorial text-2xl font-semibold text-foreground break-words min-w-0">
                    {letter.title}
                  </h2>
                  <p className="font-letter text-xs text-foreground-muted">
                    {isDelivered
                      ? `${t("dashboard.deliveredOn")} ${formatDate(letter.scheduledAt)}`
                      : `${t("dashboard.openingIn")} ${formatDate(letter.scheduledAt)}`}
                  </p>
                </div>

                {isDelivered ? (
                  <div className="space-y-4">
                    {!isUnopenedReceived && (
                      <p className="font-letter text-sm text-foreground/85 leading-relaxed pl-4 border-l-2 border-ink/30 line-clamp-3 italic">
                        &ldquo;{letter.content}&rdquo;
                      </p>
                    )}

                    {!isSentToOther &&
                      !isReceivedFromOther &&
                      letter.emotionalSnapshot && (
                        <div className="archival-folder rounded-xs p-4 text-xs font-letter space-y-2 text-foreground/80">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span className="font-semibold text-foreground uppercase text-xs tracking-wider">
                              {t("dashboard.emotionalSnapshotLabel")}
                            </span>
                            <span>
                              {t("dashboard.happinessLabel")}{" "}
                              <strong>
                                {letter.emotionalSnapshot.happinessLevel}
                              </strong>
                            </span>
                            <span>
                              {t("dashboard.anxietyLabel")}{" "}
                              <strong>
                                {letter.emotionalSnapshot.anxietyLevel}
                              </strong>
                            </span>
                            <span>
                              {t("dashboard.motivationLabel")}{" "}
                              <strong>
                                {letter.emotionalSnapshot.motivationLevel}
                              </strong>
                            </span>
                          </div>

                          {letter.predictions &&
                            letter.predictions.length > 0 && (
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-manila-border pt-2">
                                <span className="font-semibold text-foreground uppercase text-xs tracking-wider">
                                  {t("dashboard.predictionsLabel")}
                                </span>
                                <span>
                                  {hasRevealedReality
                                    ? t("dashboard.sealedComparisonDone", {
                                        count: letter.predictions.length,
                                      })
                                    : t("dashboard.sealedComparisonPending", {
                                        count: letter.predictions.length,
                                      })}
                                </span>
                              </div>
                            )}
                        </div>
                      )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {isSentToOther ? (
                        <span className="text-[11px] font-letter text-foreground-muted italic">
                          {t("recipient.dashboard.sentImmutableHint")}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => archiveCapsule(letter.id)}
                          className="border border-crease text-foreground-muted hover:text-ink hover:border-ink/40 hover:bg-manila/40 rounded-xs px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer bg-transparent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                          title={t("dashboard.archiveLetter")}
                        >
                          <Archive size={14} />
                          <span>{t("dashboard.archive")}</span>
                        </button>
                      )}

                      {isSentToOther ? (
                        <Link
                          href={`/letters/${letter.id}`}
                          className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        >
                          <Eye size={14} />
                          <span>{t("recipient.dashboard.readSentCopy")}</span>
                        </Link>
                      ) : isUnopenedReceived ? (
                        <Link
                          href={`/letters/${letter.id}`}
                          className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        >
                          <Eye size={14} />
                          <span>
                            {t("recipient.dashboard.readReceivedLetter")}
                          </span>
                        </Link>
                      ) : isReceivedFromOther ? (
                        <Link
                          href={`/letters/${letter.id}`}
                          className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        >
                          <Eye size={14} />
                          <span>
                            {t("recipient.dashboard.readReceivedLetter")}
                          </span>
                        </Link>
                      ) : isSpecialDateLetter ||
                        (!letter.emotionalSnapshot &&
                          (!letter.predictions ||
                            letter.predictions.length === 0)) ? (
                        <Link
                          href={`/letters/${letter.id}`}
                          className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        >
                          <Eye size={14} />
                          <span>{t("dashboard.readLetter")}</span>
                        </Link>
                      ) : hasRevealedReality ? (
                        <Link
                          href={`/letters/${letter.id}`}
                          className="border border-crease text-foreground hover:bg-manila/60 hover:border-wax/50 rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        >
                          <Eye size={14} />
                          <span>{t("dashboard.viewPredictionsVsReality")}</span>
                        </Link>
                      ) : (
                        <Link
                          href={`/letters/${letter.id}`}
                          className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-5 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        >
                          <Unlock size={14} />
                          <span>{t("dashboard.completeRevelation")}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="archival-folder rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-letter">
                    <div className="flex items-center gap-3">
                      <span className="text-wax">
                        <Lock size={18} />
                      </span>
                      <div className="space-y-0.5">
                        <p className="font-semibold text-foreground uppercase tracking-wider text-xs">
                          {t("dashboard.timeCapsuleSealed")}
                        </p>
                        <p className="text-foreground-muted">
                          {t("dashboard.timeCapsuleSealedDesc", {
                            days: daysLeft,
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <Link
                        href={`/letters/${letter.id}`}
                        className="postmark-stamp text-[11px] px-3.5 min-h-[44px] inline-flex items-center justify-center font-letter hover:border-ink/60 hover:bg-manila/40 transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                      >
                        <span>
                          {t("dashboard.opensInDays", { days: daysLeft })}
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => archiveCapsule(letter.id)}
                        className="border border-crease text-foreground-muted hover:text-ink hover:border-ink/40 hover:bg-manila/40 rounded-xs px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer bg-transparent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                        title={
                          isSentToOther
                            ? t("recipient.dashboard.cancelDelivery")
                            : t("dashboard.archiveLetter")
                        }
                      >
                        <Archive size={14} />
                        <span>
                          {isSentToOther
                            ? t("recipient.dashboard.cancelDelivery")
                            : t("dashboard.archive")}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="paper-sheet rounded-xs p-12 text-center max-w-xl mx-auto space-y-5">
          <div className="text-ink flex justify-center">
            {activeTab === "sent" ? (
              <Send size={40} />
            ) : activeTab === "received" ? (
              <Inbox size={40} />
            ) : (
              <Mail size={40} />
            )}
          </div>
          <h2 className="font-serif-editorial text-2xl font-semibold text-foreground">
            {activeTab === "sent"
              ? t("recipient.dashboard.emptySentTitle")
              : activeTab === "received"
                ? t("recipient.dashboard.emptyReceivedTitle")
                : t("dashboard.emptyVault")}
          </h2>
          <p className="text-xs font-letter text-foreground-muted leading-relaxed max-w-sm mx-auto">
            {activeTab === "sent"
              ? t("recipient.dashboard.emptySentDesc")
              : activeTab === "received"
                ? t("recipient.dashboard.emptyReceivedDesc")
                : t("dashboard.emptyVaultDesc")}
          </p>
          {activeTab !== "received" && (
            <Link
              href={
                activeTab === "sent"
                  ? "/letters/new?recipient=other"
                  : "/letters/new"
              }
              className="bg-wax hover:bg-wax-hover text-on-wax rounded-xs px-6 min-h-[44px] text-xs font-medium tracking-wider uppercase font-letter inline-flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
            >
              <Plus size={15} />
              <span>
                {activeTab === "sent"
                  ? t("recipient.dashboard.writeForSomeone")
                  : t("dashboard.writeFirstLetter")}
              </span>
            </Link>
          )}
        </div>
      )}

      {archivedCapsules.length > 0 && (
        <div className="mt-12 pt-8 border-t border-crease space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-ink">
                  <Archive size={18} />
                </span>
                <h2 className="font-serif-editorial text-2xl font-semibold text-foreground tracking-tight">
                  {t("dashboard.archivedLetters")}
                </h2>
              </div>
              <p className="text-xs font-letter text-foreground-muted tracking-wider">
                {t("dashboard.archivedSilentNotice")}
              </p>
            </div>
            <span className="postmark-stamp text-xs font-letter py-1 px-3 self-start sm:self-auto">
              {archivedCapsules.length} {t("dashboard.archivedCount")}
            </span>
          </div>

          <div className="space-y-3">
            {archivedCapsules.map((letter) => (
              <div
                key={letter.id}
                className="archival-folder rounded-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-letter border border-manila-border"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-letter text-xs text-foreground-muted font-semibold tracking-wider">
                      № TE-
                      {letter.docketNumber ||
                        letter.id.slice(0, 5).toUpperCase()}
                    </span>
                    <span className="postmark-stamp text-xs py-0.5 px-2 text-ink">
                      {t("dashboard.archivedSingle")}
                    </span>
                    <span className="text-foreground-muted text-[11px] inline-flex items-center gap-1">
                      <Calendar size={12} />
                      {t("dashboard.createdOn")} {formatDate(letter.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-serif-editorial text-lg font-semibold text-foreground break-words min-w-0">
                    {letter.title}
                  </h3>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => restoreCapsule(letter.id)}
                    className="border border-crease text-foreground hover:bg-manila/60 hover:text-ink hover:border-wax/40 rounded-xs px-4 py-2 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer bg-transparent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                    title={t("dashboard.restoreLetter")}
                  >
                    <RotateCcw size={14} />
                    <span>{t("dashboard.restore")}</span>
                  </button>
                  {letter.viewerRole !== "recipient" && (
                    <button
                      type="button"
                      onClick={() => {
                        const confirmMsg = t("dashboard.deleteConfirm");
                        if (window.confirm(confirmMsg)) {
                          deleteCapsule(letter.id);
                        }
                      }}
                      className="border border-crease text-foreground-muted hover:text-wax hover:border-wax/50 hover:bg-wax/5 rounded-xs px-4 py-2 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center justify-center gap-1.5 min-h-[44px] transition-all cursor-pointer bg-transparent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-wax"
                      title={t("dashboard.deleteLetter")}
                    >
                      <Trash2 size={14} />
                      <span>{t("dashboard.delete")}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
