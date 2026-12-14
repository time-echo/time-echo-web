"use client";

import React from "react";
import { useTimeEcho } from "@/lib/context/TimeEchoContext";
import { SpecialDateItem, SpecialDateQuestion } from "@/types/timeecho";
import { SpecialDateIllustration } from "./SpecialDateIllustration";
import { SpecialDateQuestionField } from "./SpecialDateQuestionField";
import {
  QuestionAnswerDraftMap,
  QuestionAnswerDraftValue,
} from "../utils/questionAnswers";

export interface SpecialDateQuestionComposerProps {
  specialDate: SpecialDateItem;
  questions: SpecialDateQuestion[];
  drafts: QuestionAnswerDraftMap;
  onChangeAnswer: (slug: string, value: QuestionAnswerDraftValue) => void;
}

export function SpecialDateQuestionComposer({
  specialDate,
  questions,
  drafts,
  onChangeAnswer,
}: SpecialDateQuestionComposerProps) {
  const { t } = useTimeEcho();

  if (questions.length === 0) return null;

  return (
    <div
      id="special-date-composer-annex"
      className="archival-folder rounded-xs border border-manila-border border-l-4 border-l-wax p-4 sm:p-5 space-y-4 animate-fade-in"
    >
      <div className="flex items-start gap-3 border-b border-manila-border pb-3 min-w-0">
        <div className="w-10 h-10 rounded-xs paper-sheet border border-crease flex items-center justify-center shrink-0">
          <SpecialDateIllustration
            iconSvg={specialDate.iconSvg}
            className="w-7 h-7 text-wax"
          />
        </div>
        <div className="space-y-0.5 min-w-0">
          <span className="text-[10px] font-letter uppercase tracking-widest font-semibold text-wax block">
            {t("specialDates.annexBadge")}
          </span>
          <h3 className="font-serif-editorial text-lg font-semibold text-foreground leading-snug">
            {t("specialDates.annexTitle", { title: specialDate.title })}
          </h3>
          <p className="text-[11px] font-letter text-foreground-muted leading-relaxed">
            {t("specialDates.annexSubtitle")}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {questions.map((question, index) => (
          <SpecialDateQuestionField
            key={question.slug}
            question={question}
            index={index}
            value={drafts[question.slug]}
            onChange={(val) => onChangeAnswer(question.slug, val)}
          />
        ))}
      </div>
    </div>
  );
}
