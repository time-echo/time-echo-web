export type LetterStatus =
  "pending" | "queued" | "delivered" | "opened" | "archived";

export type LetterViewerRole = "self" | "sender" | "recipient";

export type RecipientMode = "self" | "other";

export type PredictionCategory =
  | "city"
  | "salary"
  | "relationship"
  | "career"
  | "achievement"
  | "happiness"
  | (string & {});

export type PredictionOutcome =
  "fulfilled" | "unfulfilled" | "diverged" | "pending";

export type SupportedLanguage = "en" | "es";

export type AppearanceMode = "light" | "dark" | "system";

export type ThemeOption =
  "timeecho" | "cupcake" | "pastel" | "autumn" | "luxury" | (string & {});

export type ReflectionStyle = "reflective" | "motivational" | "nostalgic";

export type MemoryFrequency = "low" | "normal" | "frequent";

export interface EmotionalSnapshot {
  id?: string;
  letterId?: string;
  happinessLevel: number;
  anxietyLevel: number;
  motivationLevel: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Prediction {
  id: string;
  letterId?: string;
  category: PredictionCategory;
  prediction: string;
  reality?: string | null;
  matched?: boolean | null;
  outcome?: PredictionOutcome;
  createdAt?: string;
  updatedAt?: string;
}

export interface LetterStampInfo {
  slug: string;
  name: string;
  category_slug?: string;
  categorySlug?: string;
}

export interface Letter {
  id: string;
  docketNumber: string;
  title: string;
  content: string;
  email: string;
  scheduledAt: string;
  deliveredAt?: string | null;
  openedAt?: string | null;
  queuedAt?: string | null;
  status: LetterStatus;
  language: SupportedLanguage;
  timezone: string;
  revealHappiness?: number | null;
  revealAnxiety?: number | null;
  revealMotivation?: number | null;
  isWaxBroken?: boolean;
  createdAt: string;
  updatedAt: string;
  emotionalSnapshot?: EmotionalSnapshot | null;
  predictions: Prediction[];
  stampId?: string | null;
  stamp?: LetterStampInfo | null;
  specialDate?: LetterSpecialDateSummary | null;
  questionAnswers?: LetterQuestionAnswer[];
  note?: string | null;
  recipientEmail?: string | null;
  recipientName?: string | null;
  senderName?: string | null;
  isRecipientLetter?: boolean;
  viewerRole?: LetterViewerRole;
  recipientArchivedAt?: string | null;
}

export interface SharedLetter {
  docketNumber: string;
  title: string;
  content: string | null;
  senderName: string | null;
  recipientName: string | null;
  scheduledAt: string;
  deliveredAt: string | null;
  openedAt: string | null;
  isWaxBroken: boolean;
  language: SupportedLanguage;
  timezone: string;
  createdAt: string;
  stampId?: string | null;
  stamp?: LetterStampInfo | null;
  specialDate?: LetterSpecialDateSummary | null;
  questionAnswers?: LetterQuestionAnswer[];
}

export interface UserPreferences {
  email: string;
  appearanceMode: AppearanceMode;
  theme: ThemeOption;
  reflectionStyle: ReflectionStyle;
  memoryFrequency: MemoryFrequency;
  allLettersPrivate: boolean;
  anonymousAnalytics: boolean;
  automaticMemories: boolean;
  futureLetterReminders: boolean;
  monthlyCheckpoints: boolean;
  surpriseMemories: boolean;
  emotionalSummaryEmails: boolean;
  locale: SupportedLanguage;
}

export interface CreateLetterInput {
  title: string;
  content: string;
  email: string;
  scheduledAt: string;
  timezone?: string;
  language?: SupportedLanguage;
  stampId?: string | null;
  stamp_slug?: string | null;
  recipientEmail?: string;
  recipientName?: string;
  senderName?: string;
  emotionalSnapshot?: {
    happinessLevel: number;
    anxietyLevel: number;
    motivationLevel: number;
  } | null;
  predictions: Array<{
    category: PredictionCategory;
    prediction: string;
  }>;
  specialDateSlug?: string | null;
  questionAnswers?: LetterQuestionAnswerSubmission[];
}

export interface UpdateRealityPredictionInput {
  id: string;
  reality: string;
  matched?: boolean | null;
  outcome?: PredictionOutcome;
}

export interface UpdateRealityInput {
  id: string;
  revealHappiness?: number;
  revealAnxiety?: number;
  revealMotivation?: number;
  predictions?: UpdateRealityPredictionInput[];
  openedAt?: string;
  isWaxBroken?: boolean;
}

export interface EmotionalMetricSet {
  happiness: number;
  anxiety: number;
  motivation: number;
}

export interface AnalyticsMetrics {
  totalLetters: number;
  inTransitCount: number;
  deliveredCount: number;
  openedCount: number;
  archivedCount: number;
  predictionsAccuracyRate: number;
  totalPredictionsCount: number;
  evaluatedPredictionsCount: number;
  matchedPredictionsCount: number;
  unmatchedPredictionsCount: number;
  emotionalAverages: {
    baseline: EmotionalMetricSet;
    reveal: EmotionalMetricSet;
    delta: EmotionalMetricSet;
  };
}

export interface StampCategoryResponse {
  slug: string;
  name: string;
  position: number;
}

export interface StampItemResponse {
  slug: string;
  name: string;
  category_slug: string;
  categorySlug?: string;
  svg_content: string;
  svgContent?: string;
  position: number;
  active?: boolean;
}

export interface StampDetailResponse {
  slug: string;
  name: string;
  category_slug: string;
  categorySlug?: string;
  svg_content: string;
  svgContent?: string;
  position: number;
  active: boolean;
}

export interface StampFilters {
  category?: string;
  category_id?: string | number;
  category_slug?: string;
  name?: string;
  q?: string;
  query?: string;
  active?: boolean | string;
  status?: string;
  page?: number;
  perPage?: number;
  per_page?: number;
}

export interface InspirationItemResponse {
  slug: string;
  text: string;
  position: number;
  active?: boolean;
}

export interface InspirationDetailResponse {
  slug: string;
  text: string;
  position: number;
  active: boolean;
}

export interface InspirationFilters {
  text?: string;
  q?: string;
  query?: string;
  active?: boolean | string;
  status?: string;
  page?: number;
  perPage?: number;
  per_page?: number;
}

export type SpecialDateCategory =
  "celebration" | "family" | "seasonal" | "cultural" | "milestone";

export type SpecialDateQuestionType =
  "text" | "textarea" | "radio" | "checkbox" | "scale";

export interface SpecialDateQuestionOption {
  value: string;
  label: string;
}

export interface SpecialDateQuestionConfig {
  placeholder?: string;
  maxLength?: number;
  maxSelections?: number;
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface SpecialDateQuestion {
  slug: string;
  question: string;
  questionType: SpecialDateQuestionType;
  options: SpecialDateQuestionOption[];
  config: SpecialDateQuestionConfig;
  position: number;
}

export interface SpecialDateItem {
  slug: string;
  title: string;
  description: string;
  letterPlaceholder: string;
  category: SpecialDateCategory;
  iconSvg: string;
  countryCode?: string | null;
  defaultMonth: number | null;
  defaultDay: number | null;
  occurrenceDate: string | null;
  daysUntil: number | null;
  questionsCount: number;
  position: number;
  questions?: SpecialDateQuestion[];
}

export interface SpecialDateDetail extends SpecialDateItem {
  questions: SpecialDateQuestion[];
}

export interface SpecialDateFilters {
  country?: string;
  category?: string;
  q?: string;
  year?: number;
  limit?: number;
  page?: number;
  perPage?: number;
}

export interface LetterSpecialDateSummary {
  slug: string;
  title: string;
  category: SpecialDateCategory;
  iconSvg: string;
}

export type QuestionAnswerPayload =
  | { text: string }
  | { value: string; label: string }
  | { values: string[]; labels: string[] }
  | {
      value: number;
      min: number;
      max: number;
      minLabel?: string;
      maxLabel?: string;
    };

export interface LetterQuestionAnswer {
  id: string;
  questionSlug: string;
  question: string;
  questionType: SpecialDateQuestionType;
  answer: QuestionAnswerPayload;
  position: number;
}

export interface LetterQuestionAnswerSubmission {
  questionSlug: string;
  value: string | string[] | number;
}
