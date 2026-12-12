"use client";

import React, { useState } from "react";
import { Feather, Pencil, Check, Trash2, X } from "lucide-react";
import { Letter } from "@/types/timeecho";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";

const MAX_NOTE_LENGTH = 1500;

export interface NoteFromTodayCardProps {
  letter: Letter;
  onSaved?: (updated: Letter) => void;
}

export function NoteFromTodayCard({ letter, onSaved }: NoteFromTodayCardProps) {
  const { updateLetterNote, t, locale } = useTimeEcho();
  const savedNote = letter.noteFromToday?.trim() || "";
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(savedNote);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const dateLocale = locale === "en" ? "en-US" : "es-ES";
  const formattedUpdatedAt = letter.noteFromTodayUpdatedAt
    ? new Date(letter.noteFromTodayUpdatedAt).toLocaleDateString(dateLocale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const showEditor = isEditing || !savedNote;

  const handleStartEdit = () => {
    setDraft(savedNote);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setDraft(savedNote);
    setErrorMessage(null);
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed && !savedNote) return;

    setIsSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await updateLetterNote(letter.id, trimmed || null);
      setDraft(updated.noteFromToday?.trim() || "");
      setIsEditing(false);
      setStatusMessage(
        trimmed ? t("noteFromToday.saved") : t("noteFromToday.cleared"),
      );
      onSaved?.(updated);
    } catch {
      setErrorMessage(t("noteFromToday.saveError"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await updateLetterNote(letter.id, null);
      setDraft("");
      setIsEditing(false);
      setStatusMessage(t("noteFromToday.cleared"));
      onSaved?.(updated);
    } catch {
      setErrorMessage(t("noteFromToday.saveError"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label={t("noteFromToday.title")}
      className="archival-folder rounded-xs p-6 sm:p-8 space-y-4 border border-manila-border"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-manila-border pb-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-foreground-muted font-letter">
            <Feather size={12} className="text-wax" aria-hidden="true" />
            <span>{t("noteFromToday.badge")}</span>
          </div>
          <h2 className="font-serif-editorial text-xl font-semibold text-foreground">
            {t("noteFromToday.title")}
          </h2>
          <p className="text-xs font-letter text-foreground-muted">
            {t("noteFromToday.subtitle")}
          </p>
        </div>

        {savedNote && !showEditor && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStartEdit}
              className="border border-crease text-foreground-muted hover:text-ink hover:border-ink/40 hover:bg-manila/40 rounded-xs px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider font-letter inline-flex items-center gap-1.5 transition-colors cursor-pointer bg-transparent"
            >
              <Pencil size={12} />
              <span>{t("noteFromToday.edit")}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={isSaving}
              className="border border-crease text-foreground-muted hover:text-wax hover:border-wax/40 hover:bg-wax/5 rounded-xs px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider font-letter inline-flex items-center gap-1.5 transition-colors cursor-pointer bg-transparent disabled:opacity-50"
            >
              <Trash2 size={12} />
              <span>{t("noteFromToday.remove")}</span>
            </button>
          </div>
        )}
      </div>

      {!showEditor && savedNote ? (
        <div className="paper-sheet rounded-xs p-5 border border-crease space-y-3">
          <p className="font-letter text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
            {savedNote}
          </p>
          {formattedUpdatedAt && (
            <p className="text-[10px] font-letter uppercase tracking-wider text-foreground-muted pt-2 border-t border-crease/60">
              {t("noteFromToday.updatedOn", { date: formattedUpdatedAt })}
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (statusMessage) setStatusMessage(null);
            }}
            maxLength={MAX_NOTE_LENGTH}
            rows={4}
            placeholder={t("noteFromToday.placeholder")}
            aria-label={t("noteFromToday.title")}
            className="w-full paper-sheet rounded-xs px-4 py-3 text-sm border border-crease text-foreground font-letter placeholder:text-foreground-muted/50 focus:border-wax focus:outline-none resize-y leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-letter text-foreground-muted">
              {t("noteFromToday.charCount", {
                count: draft.length,
                max: MAX_NOTE_LENGTH,
              })}
            </span>

            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="border border-crease text-foreground-muted hover:text-ink hover:bg-manila/40 rounded-xs px-3.5 py-2 text-xs font-medium uppercase tracking-wider font-letter inline-flex items-center gap-1.5 transition-colors cursor-pointer bg-transparent"
                >
                  <X size={13} />
                  <span>{t("noteFromToday.cancel")}</span>
                </button>
              )}
              <button
                type="submit"
                disabled={isSaving || (!draft.trim() && !savedNote)}
                className="bg-wax text-on-wax hover:opacity-90 rounded-xs px-4 py-2 text-xs font-semibold uppercase tracking-wider font-letter inline-flex items-center gap-1.5 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check size={13} />
                <span>
                  {isSaving
                    ? t("noteFromToday.saving")
                    : t("noteFromToday.save")}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}

      {statusMessage && (
        <p className="text-xs font-letter text-ink" role="status">
          {statusMessage}
        </p>
      )}

      {errorMessage && (
        <p className="text-xs font-letter text-wax" role="alert">
          {errorMessage}
        </p>
      )}
    </section>
  );
}
