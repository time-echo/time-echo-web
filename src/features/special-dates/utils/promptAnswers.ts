import type {
  LetterPromptAnswerSubmission,
  SpecialDatePrompt,
} from "@/types/timeecho";

export type PromptAnswerDraftValue = string | string[] | number | undefined;
export type PromptAnswerDraftMap = Record<string, PromptAnswerDraftValue>;

export function getDefaultScaleValue(prompt: SpecialDatePrompt): number {
  const min = prompt.config.min ?? 1;
  const max = prompt.config.max ?? 5;
  return Math.ceil((min + max) / 2);
}

export function getInitialDraftForPrompts(
  prompts: SpecialDatePrompt[],
  existing: PromptAnswerDraftMap = {},
): PromptAnswerDraftMap {
  const next: PromptAnswerDraftMap = { ...existing };
  for (const prompt of prompts) {
    if (next[prompt.slug] !== undefined) continue;
    if (prompt.questionType === "checkbox") {
      next[prompt.slug] = [];
    } else if (prompt.questionType === "scale") {
      next[prompt.slug] = getDefaultScaleValue(prompt);
    } else {
      next[prompt.slug] = "";
    }
  }
  return next;
}

export function buildPromptAnswerSubmissions(
  prompts: SpecialDatePrompt[],
  drafts: PromptAnswerDraftMap,
): LetterPromptAnswerSubmission[] {
  const result: LetterPromptAnswerSubmission[] = [];

  for (const prompt of prompts) {
    const raw = drafts[prompt.slug];
    if (prompt.questionType === "scale") {
      const min = prompt.config.min ?? 1;
      const max = prompt.config.max ?? 5;
      const num =
        raw === undefined || raw === null || raw === ""
          ? getDefaultScaleValue(prompt)
          : typeof raw === "number"
            ? raw
            : Number(raw);
      if (!Number.isNaN(num) && num >= min && num <= max) {
        result.push({ promptSlug: prompt.slug, value: num });
      }
      continue;
    }

    if (raw === undefined || raw === null) continue;

    switch (prompt.questionType) {
      case "text":
      case "textarea": {
        const text = typeof raw === "string" ? raw.trim() : "";
        if (text.length > 0) {
          result.push({ promptSlug: prompt.slug, value: text });
        }
        break;
      }
      case "radio": {
        const val = typeof raw === "string" ? raw.trim() : "";
        if (val && prompt.options.some((o) => o.value === val)) {
          result.push({ promptSlug: prompt.slug, value: val });
        }
        break;
      }
      case "checkbox": {
        const vals = Array.isArray(raw) ? raw : [];
        const allowed = new Set(prompt.options.map((o) => o.value));
        const filtered = vals.filter((v) => allowed.has(v));
        const limited = prompt.config.maxSelections
          ? filtered.slice(0, prompt.config.maxSelections)
          : filtered;
        if (limited.length > 0) {
          result.push({ promptSlug: prompt.slug, value: limited });
        }
        break;
      }
    }
  }

  return result;
}
