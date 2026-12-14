import type {
  LetterQuestionAnswerSubmission,
  SpecialDateQuestion,
} from "@/types/timeecho";

export type QuestionAnswerDraftValue = string | string[] | number | undefined;
export type QuestionAnswerDraftMap = Record<string, QuestionAnswerDraftValue>;

export function getInitialDraftForQuestions(
  questions: SpecialDateQuestion[],
  existing: QuestionAnswerDraftMap = {},
): QuestionAnswerDraftMap {
  const next: QuestionAnswerDraftMap = { ...existing };
  for (const question of questions) {
    if (next[question.slug] !== undefined) continue;
    if (question.questionType === "checkbox") {
      next[question.slug] = [];
    } else if (question.questionType === "scale") {
      next[question.slug] = undefined;
    } else {
      next[question.slug] = "";
    }
  }
  return next;
}

export function buildQuestionAnswerSubmissions(
  questions: SpecialDateQuestion[],
  drafts: QuestionAnswerDraftMap,
): LetterQuestionAnswerSubmission[] {
  const result: LetterQuestionAnswerSubmission[] = [];

  for (const question of questions) {
    const raw = drafts[question.slug];
    if (raw === undefined || raw === null || raw === "") continue;

    switch (question.questionType) {
      case "text":
      case "textarea": {
        const text = typeof raw === "string" ? raw.trim() : "";
        if (text.length > 0) {
          result.push({ questionSlug: question.slug, value: text });
        }
        break;
      }
      case "radio": {
        const val = typeof raw === "string" ? raw.trim() : "";
        if (val && question.options.some((o) => o.value === val)) {
          result.push({ questionSlug: question.slug, value: val });
        }
        break;
      }
      case "checkbox": {
        const vals = Array.isArray(raw) ? raw : [];
        const allowed = new Set(question.options.map((o) => o.value));
        const filtered = vals.filter((v) => allowed.has(v));
        const limited = question.config.maxSelections
          ? filtered.slice(0, question.config.maxSelections)
          : filtered;
        if (limited.length > 0) {
          result.push({ questionSlug: question.slug, value: limited });
        }
        break;
      }
      case "scale": {
        const min = question.config.min ?? 1;
        const max = question.config.max ?? 5;
        const num = typeof raw === "number" ? raw : Number(raw);
        if (!Number.isNaN(num) && num >= min && num <= max) {
          result.push({ questionSlug: question.slug, value: num });
        }
        break;
      }
    }
  }

  return result;
}
