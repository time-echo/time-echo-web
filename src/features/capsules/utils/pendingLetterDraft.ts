import type { HorizonPreset } from "@/features/capsules/hooks/useLetterComposer";
import type { QuestionAnswerDraftMap } from "@/features/special-dates";
import type { RecipientMode } from "@/types/timeecho";

export const PENDING_LETTER_DRAFT_STORAGE_KEY = "timeecho_pending_letter_draft";
export const PENDING_LETTER_DRAFT_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface PendingLetterDraft {
  source: "landing" | "special_date";
  specialDateSlug?: string | null;
  recipientMode: RecipientMode;
  title?: string;
  content: string;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  scheduledAt: string;
  horizonPreset: HorizonPreset;
  selectedHorizonDays?: number;
  showCustomDate?: boolean;
  stampId?: string | null;
  selectedPromptId?: string | null;
  questionDrafts?: QuestionAnswerDraftMap;
  savedAt: number;
}

export interface PendingLetterDraftFilter {
  source?: "landing" | "special_date";
  specialDateSlug?: string | null;
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function savePendingLetterDraft(
  draft: Omit<PendingLetterDraft, "savedAt">,
  now: number = Date.now(),
): void {
  const storage = getStorage();
  if (!storage) return;

  const payload: PendingLetterDraft = {
    ...draft,
    savedAt: now,
  };

  try {
    storage.setItem(PENDING_LETTER_DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

export function loadPendingLetterDraft(
  filter?: PendingLetterDraftFilter,
  now: number = Date.now(),
): PendingLetterDraft | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(PENDING_LETTER_DRAFT_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<PendingLetterDraft> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.savedAt !== "number" ||
      (parsed.source !== "landing" && parsed.source !== "special_date")
    ) {
      storage.removeItem(PENDING_LETTER_DRAFT_STORAGE_KEY);
      return null;
    }

    if (now - parsed.savedAt > PENDING_LETTER_DRAFT_TTL_MS) {
      storage.removeItem(PENDING_LETTER_DRAFT_STORAGE_KEY);
      return null;
    }

    if (filter?.source && parsed.source !== filter.source) {
      return null;
    }

    if (
      filter?.specialDateSlug !== undefined &&
      (parsed.specialDateSlug ?? null) !== (filter.specialDateSlug ?? null)
    ) {
      return null;
    }

    return {
      source: parsed.source,
      specialDateSlug: parsed.specialDateSlug ?? null,
      recipientMode: parsed.recipientMode === "other" ? "other" : "self",
      title: typeof parsed.title === "string" ? parsed.title : undefined,
      content: typeof parsed.content === "string" ? parsed.content : "",
      recipientName:
        typeof parsed.recipientName === "string" ? parsed.recipientName : "",
      recipientEmail:
        typeof parsed.recipientEmail === "string" ? parsed.recipientEmail : "",
      senderName:
        typeof parsed.senderName === "string" ? parsed.senderName : "",
      scheduledAt:
        typeof parsed.scheduledAt === "string" ? parsed.scheduledAt : "",
      horizonPreset: parsed.horizonPreset ?? "1y",
      selectedHorizonDays:
        typeof parsed.selectedHorizonDays === "number"
          ? parsed.selectedHorizonDays
          : undefined,
      showCustomDate:
        typeof parsed.showCustomDate === "boolean"
          ? parsed.showCustomDate
          : undefined,
      stampId: typeof parsed.stampId === "string" ? parsed.stampId : null,
      selectedPromptId:
        typeof parsed.selectedPromptId === "string"
          ? parsed.selectedPromptId
          : null,
      questionDrafts:
        parsed.questionDrafts && typeof parsed.questionDrafts === "object"
          ? parsed.questionDrafts
          : undefined,
      savedAt: parsed.savedAt,
    };
  } catch {
    try {
      storage.removeItem(PENDING_LETTER_DRAFT_STORAGE_KEY);
    } catch {}
    return null;
  }
}

export function clearPendingLetterDraft(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(PENDING_LETTER_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getPendingDraftRedirectPath(draft: PendingLetterDraft): string {
  if (draft.source === "special_date" && draft.specialDateSlug) {
    return `/special-dates/${draft.specialDateSlug}`;
  }
  return "/";
}
