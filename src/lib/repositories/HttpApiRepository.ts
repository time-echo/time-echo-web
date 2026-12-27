import { ICapsuleRepository } from "./ICapsuleRepository";
import {
  Letter,
  LetterViewerRole,
  SharedLetter,
  CreateLetterInput,
  UpdateRealityInput,
  Prediction,
  PredictionCategory,
  PredictionOutcome,
  EmotionalSnapshot,
  StampCategoryResponse,
  StampItemResponse,
  StampDetailResponse,
  LetterStampInfo,
  StampFilters,
  InspirationItemResponse,
  InspirationDetailResponse,
  InspirationFilters,
  SpecialDateItem,
  SpecialDateDetail,
  SpecialDateFilters,
  LetterSpecialDateSummary,
  LetterQuestionAnswer,
  QuestionAnswerPayload,
  SpecialDateQuestionType,
  SpecialDateCategory,
} from "@/types/timeecho";

export class ApiError extends Error {
  public status: number;
  public code: string;
  public details?: Record<string, string[]>;
  public requestId?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>,
    requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

interface RawEmotionalSnapshot {
  id?: string | number;
  happiness_level?: number;
  happinessLevel?: number;
  anxiety_level?: number;
  anxietyLevel?: number;
  motivation_level?: number;
  motivationLevel?: number;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

interface RawPredictionResponse {
  id: string | number;
  category: PredictionCategory;
  prediction: string;
  reality?: string | null;
  matched?: boolean | null;
  outcome?: PredictionOutcome;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

interface RawLetterResponse {
  id: string | number;
  docket_number?: string;
  docketNumber?: string;
  title: string;
  content: string;
  email: string;
  scheduled_at?: string;
  scheduledAt?: string;
  delivered_at?: string | null;
  deliveredAt?: string | null;
  opened_at?: string | null;
  openedAt?: string | null;
  queued_at?: string | null;
  queuedAt?: string | null;
  status: string;
  language?: string;
  timezone?: string;
  reveal_happiness?: number | null;
  revealHappiness?: number | null;
  reveal_anxiety?: number | null;
  revealAnxiety?: number | null;
  reveal_motivation?: number | null;
  revealMotivation?: number | null;
  is_wax_broken?: boolean;
  isWaxBroken?: boolean;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  emotional_snapshot?: RawEmotionalSnapshot | null;
  emotionalSnapshot?: RawEmotionalSnapshot | null;
  predictions?: RawPredictionResponse[];
  stamp_id?: string | number | null;
  stampId?: string | number | null;
  stamp_slug?: string | null;
  stampSlug?: string | null;
  stamp?: LetterStampInfo | null;
  special_date?: {
    slug: string;
    title: string;
    category: SpecialDateCategory;
    icon_svg?: string;
    iconSvg?: string;
  } | null;
  specialDate?: {
    slug: string;
    title: string;
    category: SpecialDateCategory;
    icon_svg?: string;
    iconSvg?: string;
  } | null;
  question_answers?: Array<{
    id: string | number;
    question_slug?: string;
    questionSlug?: string;
    question: string;
    question_type?: SpecialDateQuestionType;
    questionType?: SpecialDateQuestionType;
    answer: QuestionAnswerPayload;
    position: number;
  }>;
  questionAnswers?: Array<{
    id: string | number;
    question_slug?: string;
    questionSlug?: string;
    question: string;
    question_type?: SpecialDateQuestionType;
    questionType?: SpecialDateQuestionType;
    answer: QuestionAnswerPayload;
    position: number;
  }>;
  note?: string | null;
  recipient_email?: string | null;
  recipientEmail?: string | null;
  recipient_name?: string | null;
  recipientName?: string | null;
  sender_name?: string | null;
  senderName?: string | null;
  is_recipient_letter?: boolean;
  isRecipientLetter?: boolean;
  viewer_role?: LetterViewerRole;
  viewerRole?: LetterViewerRole;
  recipient_archived_at?: string | null;
  recipientArchivedAt?: string | null;
}

interface RawSharedLetterResponse {
  docket_number?: string;
  docketNumber?: string;
  title: string;
  content?: string | null;
  sender_name?: string | null;
  senderName?: string | null;
  recipient_name?: string | null;
  recipientName?: string | null;
  scheduled_at?: string;
  scheduledAt?: string;
  delivered_at?: string | null;
  deliveredAt?: string | null;
  opened_at?: string | null;
  openedAt?: string | null;
  created_at?: string;
  createdAt?: string;
  language?: string;
  timezone?: string;
  is_wax_broken?: boolean;
  isWaxBroken?: boolean;
  stamp?: LetterStampInfo | null;
  stamp_slug?: string | null;
  stampSlug?: string | null;
  stamp_id?: string | number | null;
  stampId?: string | number | null;
  special_date?: {
    slug: string;
    title: string;
    category: SpecialDateCategory;
    icon_svg?: string;
    iconSvg?: string;
  } | null;
  specialDate?: {
    slug: string;
    title: string;
    category: SpecialDateCategory;
    icon_svg?: string;
    iconSvg?: string;
  } | null;
  question_answers?: Array<{
    id: string | number;
    question_slug?: string;
    questionSlug?: string;
    question: string;
    question_type?: SpecialDateQuestionType;
    questionType?: SpecialDateQuestionType;
    answer: QuestionAnswerPayload;
    position: number;
  }>;
  questionAnswers?: Array<{
    id: string | number;
    question_slug?: string;
    questionSlug?: string;
    question: string;
    question_type?: SpecialDateQuestionType;
    questionType?: SpecialDateQuestionType;
    answer: QuestionAnswerPayload;
    position: number;
  }>;
}

interface ApiErrorPayload {
  error?:
    | {
        code?: string;
        message?: string;
        details?: Record<string, string[]>;
        requestId?: string;
      }
    | string;
  message?: string;
}

export interface HttpApiRepositoryOptions {
  baseUrl?: string;
  getToken?: () => string | null;
  getLocale?: () => string;
}

export class HttpApiRepository implements ICapsuleRepository {
  private baseUrl: string;
  private customGetToken?: () => string | null;
  private customGetLocale?: () => string;

  constructor(options?: HttpApiRepositoryOptions | string) {
    if (typeof options === "string") {
      this.baseUrl = options;
    } else {
      this.baseUrl = options?.baseUrl || "/api";
      this.customGetToken = options?.getToken;
      this.customGetLocale = options?.getLocale;
    }
  }

  private resolveToken(): string | null {
    if (this.customGetToken) {
      return this.customGetToken();
    }
    if (typeof window !== "undefined") {
      try {
        return window.localStorage.getItem("timeecho_session_token");
      } catch {
        return null;
      }
    }
    return null;
  }

  private resolveLocale(): string {
    if (this.customGetLocale) {
      return this.customGetLocale();
    }
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem("timeecho_locale");
        if (saved) return saved;
      } catch {
        return "es";
      }
      if (document.documentElement.lang) {
        return document.documentElement.lang;
      }
    }
    return "es";
  }

  private mapResponseToDomain(data: RawLetterResponse): Letter {
    const docketNumber =
      data.docketNumber ||
      data.docket_number ||
      `TE-${String(data.id).padStart(5, "0")}`;

    const rawSnap = data.emotionalSnapshot || data.emotional_snapshot;
    const emotionalSnapshot: EmotionalSnapshot | null = rawSnap
      ? {
          id: rawSnap.id ? String(rawSnap.id) : undefined,
          letterId: String(data.id),
          happinessLevel:
            rawSnap.happinessLevel ?? rawSnap.happiness_level ?? 5,
          anxietyLevel: rawSnap.anxietyLevel ?? rawSnap.anxiety_level ?? 5,
          motivationLevel:
            rawSnap.motivationLevel ?? rawSnap.motivation_level ?? 5,
          createdAt: rawSnap.createdAt || rawSnap.created_at,
          updatedAt: rawSnap.updatedAt || rawSnap.updated_at,
        }
      : null;

    const rawPredictions = data.predictions || [];
    const predictions: Prediction[] = rawPredictions.map((p) => {
      const isMatched = p.matched !== undefined ? p.matched : null;
      let outcome = p.outcome;
      if (!outcome && isMatched !== null) {
        outcome = isMatched ? "fulfilled" : "diverged";
      }

      return {
        id: String(p.id),
        letterId: String(data.id),
        category: p.category,
        prediction: p.prediction,
        reality: p.reality ?? null,
        matched: isMatched,
        outcome: outcome || "pending",
        createdAt: p.createdAt || p.created_at,
        updatedAt: p.updatedAt || p.updated_at,
      };
    });

    const revealHappiness =
      data.revealHappiness ?? data.reveal_happiness ?? null;

    const isWaxBroken =
      data.isWaxBroken !== undefined
        ? Boolean(data.isWaxBroken)
        : data.is_wax_broken !== undefined
          ? Boolean(data.is_wax_broken)
          : Boolean(
              (data.openedAt || data.opened_at) &&
              (!emotionalSnapshot || revealHappiness != null),
            );

    const rawStamp = data.stamp;
    let stamp: LetterStampInfo | null = null;
    if (rawStamp && typeof rawStamp === "object" && rawStamp.slug) {
      stamp = {
        slug: rawStamp.slug,
        name: rawStamp.name,
        category_slug: rawStamp.category_slug || rawStamp.categorySlug || "",
        categorySlug: rawStamp.categorySlug || rawStamp.category_slug || "",
      };
    }

    const stampId =
      stamp?.slug ||
      data.stamp_slug ||
      data.stampSlug ||
      (data.stamp_id != null ? String(data.stamp_id) : null) ||
      (data.stampId != null ? String(data.stampId) : null) ||
      null;

    const rawSpecialDate = data.specialDate ?? data.special_date ?? null;
    const specialDate: LetterSpecialDateSummary | null = rawSpecialDate
      ? {
          slug: rawSpecialDate.slug,
          title: rawSpecialDate.title,
          category: rawSpecialDate.category,
          iconSvg: rawSpecialDate.iconSvg || rawSpecialDate.icon_svg || "",
        }
      : null;

    const rawQuestionAnswers =
      data.questionAnswers ?? data.question_answers ?? [];
    const questionAnswers: LetterQuestionAnswer[] = rawQuestionAnswers.map(
      (qa) => ({
        id: String(qa.id),
        questionSlug: qa.questionSlug || qa.question_slug || "",
        question: qa.question,
        questionType: qa.questionType || qa.question_type || "textarea",
        answer: qa.answer,
        position: qa.position,
      }),
    );

    const recipientEmail = data.recipientEmail ?? data.recipient_email ?? null;
    const recipientName = data.recipientName ?? data.recipient_name ?? null;
    const senderName = data.senderName ?? data.sender_name ?? null;
    const isRecipientLetter =
      data.isRecipientLetter !== undefined
        ? Boolean(data.isRecipientLetter)
        : data.is_recipient_letter !== undefined
          ? Boolean(data.is_recipient_letter)
          : Boolean(recipientEmail && recipientEmail !== data.email);
    const viewerRole: LetterViewerRole =
      data.viewerRole ||
      data.viewer_role ||
      (isRecipientLetter ? "sender" : "self");
    const recipientArchivedAt =
      data.recipientArchivedAt ?? data.recipient_archived_at ?? null;

    return {
      id: String(data.id),
      docketNumber,
      title: data.title,
      content: data.content,
      email: data.email,
      scheduledAt:
        data.scheduledAt || data.scheduled_at || new Date().toISOString(),
      deliveredAt: data.deliveredAt ?? data.delivered_at ?? null,
      openedAt: data.openedAt ?? data.opened_at ?? null,
      queuedAt: data.queuedAt ?? data.queued_at ?? null,
      status: (data.status as Letter["status"]) || "pending",
      language: (data.language as Letter["language"]) || "es",
      timezone: data.timezone || "UTC",
      revealHappiness,
      revealAnxiety: data.revealAnxiety ?? data.reveal_anxiety ?? null,
      revealMotivation: data.revealMotivation ?? data.reveal_motivation ?? null,
      isWaxBroken,
      createdAt: data.createdAt || data.created_at || new Date().toISOString(),
      updatedAt: data.updatedAt || data.updated_at || new Date().toISOString(),
      emotionalSnapshot,
      predictions,
      stampId,
      stamp,
      specialDate,
      questionAnswers,
      note: data.note ?? null,
      recipientEmail,
      recipientName,
      senderName,
      isRecipientLetter,
      viewerRole,
      recipientArchivedAt,
    };
  }

  private mapSharedResponseToDomain(
    data: RawSharedLetterResponse,
  ): SharedLetter {
    const rawStamp = data.stamp;
    let stamp: LetterStampInfo | null = null;
    if (rawStamp && typeof rawStamp === "object" && rawStamp.slug) {
      stamp = {
        slug: rawStamp.slug,
        name: rawStamp.name,
        category_slug: rawStamp.category_slug || rawStamp.categorySlug || "",
        categorySlug: rawStamp.categorySlug || rawStamp.category_slug || "",
      };
    }

    const stampId =
      stamp?.slug ||
      data.stamp_slug ||
      data.stampSlug ||
      (data.stamp_id != null ? String(data.stamp_id) : null) ||
      (data.stampId != null ? String(data.stampId) : null) ||
      null;

    const rawSpecialDate = data.specialDate ?? data.special_date ?? null;
    const specialDate: LetterSpecialDateSummary | null = rawSpecialDate
      ? {
          slug: rawSpecialDate.slug,
          title: rawSpecialDate.title,
          category: rawSpecialDate.category,
          iconSvg: rawSpecialDate.iconSvg || rawSpecialDate.icon_svg || "",
        }
      : null;

    const rawQuestionAnswers =
      data.questionAnswers ?? data.question_answers ?? [];
    const questionAnswers: LetterQuestionAnswer[] = rawQuestionAnswers.map(
      (qa) => ({
        id: String(qa.id),
        questionSlug: qa.questionSlug || qa.question_slug || "",
        question: qa.question,
        questionType: qa.questionType || qa.question_type || "textarea",
        answer: qa.answer,
        position: qa.position,
      }),
    );

    const openedAt = data.openedAt ?? data.opened_at ?? null;
    const isWaxBroken =
      data.isWaxBroken !== undefined
        ? Boolean(data.isWaxBroken)
        : data.is_wax_broken !== undefined
          ? Boolean(data.is_wax_broken)
          : Boolean(openedAt);

    return {
      docketNumber: data.docketNumber || data.docket_number || "",
      title: data.title,
      content: data.content ?? null,
      senderName: data.senderName ?? data.sender_name ?? null,
      recipientName: data.recipientName ?? data.recipient_name ?? null,
      scheduledAt:
        data.scheduledAt || data.scheduled_at || new Date().toISOString(),
      deliveredAt: data.deliveredAt ?? data.delivered_at ?? null,
      openedAt,
      isWaxBroken,
      language: (data.language as SharedLetter["language"]) || "es",
      timezone: data.timezone || "UTC",
      createdAt: data.createdAt || data.created_at || new Date().toISOString(),
      stampId,
      stamp,
      specialDate,
      questionAnswers,
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    config?: { unauthenticated?: boolean },
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = config?.unauthenticated ? null : this.resolveToken();
    const locale = this.resolveLocale();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Locale": locale,
      "Accept-Language": locale,
      ...((options.headers as Record<string, string>) || {}),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
      headers["X-Session-Token"] = token;
    }

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: config?.unauthenticated ? "same-origin" : "include",
    });

    if (!res.ok) {
      let errorData: ApiErrorPayload | null = null;
      try {
        errorData = (await res.json()) as ApiErrorPayload;
      } catch {
        const errorText = await res.text().catch(() => "");
        errorData = { message: errorText || res.statusText };
      }

      if (errorData?.error && typeof errorData.error === "object") {
        throw new ApiError(
          res.status,
          errorData.error.code || "api_error",
          errorData.error.message || `Request failed with status ${res.status}`,
          errorData.error.details,
          errorData.error.requestId,
        );
      }

      const fallbackMsg =
        typeof errorData?.error === "string"
          ? errorData.error
          : errorData?.message || `HTTP ${res.status} on ${endpoint}`;

      throw new ApiError(
        res.status,
        res.status === 401 ? "unauthorized" : "request_failed",
        fallbackMsg,
      );
    }

    if (res.status === 204 || res.headers.get("content-length") === "0") {
      return undefined as unknown as T;
    }

    const json = (await res.json()) as { data?: T } | T;

    if (json && typeof json === "object" && "data" in json) {
      return json.data as T;
    }

    return json as T;
  }

  async getAll(params?: {
    status?: string;
    box?: string;
    page?: number;
    perPage?: number;
  }): Promise<Letter[]> {
    const queryParts: string[] = [];
    if (params?.status) {
      queryParts.push(`status=${encodeURIComponent(params.status)}`);
    }
    if (params?.box) {
      queryParts.push(`box=${encodeURIComponent(params.box)}`);
    }
    if (params?.page) {
      queryParts.push(`page=${encodeURIComponent(params.page)}`);
    }
    if (params?.perPage) {
      queryParts.push(`perPage=${encodeURIComponent(params.perPage)}`);
    }

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    const data = await this.request<RawLetterResponse[]>(
      `/letters${queryString}`,
    );
    return Array.isArray(data)
      ? data.map((item) => this.mapResponseToDomain(item))
      : [];
  }

  async getById(id: string): Promise<Letter | null> {
    try {
      const data = await this.request<RawLetterResponse>(
        `/letters/${encodeURIComponent(id)}`,
      );
      return data ? this.mapResponseToDomain(data) : null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      return null;
    }
  }

  async create(input: CreateLetterInput): Promise<Letter> {
    const stampSlug = input.stamp_slug || input.stampId || undefined;
    const normalizedRecipientEmail = input.recipientEmail?.trim().toLowerCase();
    const isRecipientLetter = Boolean(
      normalizedRecipientEmail &&
      normalizedRecipientEmail !== input.email.trim().toLowerCase(),
    );

    const payload = {
      letter: {
        title: input.title,
        content: input.content,
        email: input.email,
        scheduled_at: input.scheduledAt,
        deliver_at: input.scheduledAt,
        language: input.language || this.resolveLocale() || "es",
        timezone:
          input.timezone ||
          (typeof Intl !== "undefined"
            ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
            : "UTC"),
        stamp_slug: stampSlug,
        special_date_slug: input.specialDateSlug || undefined,
        ...(isRecipientLetter
          ? {
              recipient_email: normalizedRecipientEmail,
              recipient_name: input.recipientName?.trim() || undefined,
              sender_name: input.senderName?.trim() || undefined,
            }
          : {}),
        ...(!isRecipientLetter && input.emotionalSnapshot
          ? {
              emotional_snapshot_attributes: {
                happiness_level: input.emotionalSnapshot.happinessLevel,
                anxiety_level: input.emotionalSnapshot.anxietyLevel,
                motivation_level: input.emotionalSnapshot.motivationLevel,
              },
            }
          : {}),
        predictions_attributes: isRecipientLetter
          ? []
          : input.predictions.map((p) => ({
              category: p.category,
              prediction: p.prediction,
            })),
        ...(input.questionAnswers && input.questionAnswers.length > 0
          ? {
              question_answers_attributes: input.questionAnswers.map((qa) => ({
                question_slug: qa.questionSlug,
                value: qa.value,
              })),
            }
          : {}),
      },
    };

    const data = await this.request<RawLetterResponse>("/letters", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return this.mapResponseToDomain(data);
  }

  async getStamps(
    locale?: string,
    filters?: StampFilters,
  ): Promise<StampItemResponse[]> {
    const loc = locale || this.resolveLocale();
    const query = new URLSearchParams();

    const categoryParam =
      filters?.category || filters?.category_slug || filters?.category_id;
    if (categoryParam) query.set("category", String(categoryParam));

    if (filters?.q) {
      query.set("q", filters.q);
    } else if (filters?.name) {
      query.set("name", filters.name);
    } else if (filters?.query) {
      query.set("q", filters.query);
    }

    if (filters?.active !== undefined) {
      query.set("active", String(filters.active));
    } else if (filters?.status) {
      query.set("status", filters.status);
    }

    if (filters?.page) query.set("page", String(filters.page));
    const perPage = filters?.perPage ?? filters?.per_page;
    if (perPage) query.set("per_page", String(perPage));

    const qs = query.toString();
    const endpoint = `/stamps${qs ? `?${qs}` : ""}`;
    const data = await this.request<
      | StampItemResponse[]
      | { stamps?: StampItemResponse[]; data?: StampItemResponse[] }
    >(endpoint, {
      headers: {
        "X-Locale": loc,
        "Accept-Language": loc,
      },
    });
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object") {
      if (Array.isArray(data.stamps)) return data.stamps;
      if (Array.isArray(data.data)) return data.data;
    }
    return [];
  }

  async getStampCategories(locale?: string): Promise<StampCategoryResponse[]> {
    const loc = locale || this.resolveLocale();
    const data = await this.request<
      | StampCategoryResponse[]
      | {
          stamp_categories?: StampCategoryResponse[];
          stampCategories?: StampCategoryResponse[];
          data?: StampCategoryResponse[];
        }
    >("/stamp_categories", {
      headers: {
        "X-Locale": loc,
        "Accept-Language": loc,
      },
    });

    if (Array.isArray(data)) {
      return data;
    }

    if (data && typeof data === "object") {
      if (Array.isArray(data.stamp_categories)) {
        return data.stamp_categories;
      }
      if (Array.isArray(data.stampCategories)) {
        return data.stampCategories;
      }
      if (Array.isArray(data.data)) {
        return data.data;
      }
    }

    return [];
  }

  async getStampBySlug(
    slug: string,
    locale?: string,
  ): Promise<StampDetailResponse | null> {
    const loc = locale || this.resolveLocale();
    try {
      const data = await this.request<StampDetailResponse>(
        `/stamps/${encodeURIComponent(slug)}`,
        {
          headers: { "X-Locale": loc },
        },
      );
      return data || null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      return null;
    }
  }

  async getInspirations(
    locale?: string,
    filters?: InspirationFilters,
  ): Promise<InspirationItemResponse[]> {
    const loc = locale || this.resolveLocale();
    const query = new URLSearchParams();

    if (filters?.q) {
      query.set("q", filters.q);
    } else if (filters?.text) {
      query.set("text", filters.text);
    } else if (filters?.query) {
      query.set("q", filters.query);
    }

    if (filters?.active !== undefined) {
      query.set("active", String(filters.active));
    } else if (filters?.status) {
      query.set("status", filters.status);
    }

    if (filters?.page) query.set("page", String(filters.page));
    const perPage = filters?.perPage ?? filters?.per_page;
    if (perPage) query.set("per_page", String(perPage));

    const qs = query.toString();
    const endpoint = `/inspirations${qs ? `?${qs}` : ""}`;
    const data = await this.request<
      | InspirationItemResponse[]
      | {
          inspirations?: InspirationItemResponse[];
          data?: InspirationItemResponse[];
        }
    >(endpoint, {
      headers: {
        "X-Locale": loc,
        "Accept-Language": loc,
      },
    });
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object") {
      if (Array.isArray(data.inspirations)) return data.inspirations;
      if (Array.isArray(data.data)) return data.data;
    }
    return [];
  }

  async getInspirationBySlug(
    slug: string,
    locale?: string,
  ): Promise<InspirationDetailResponse | null> {
    const loc = locale || this.resolveLocale();
    try {
      const data = await this.request<
        InspirationDetailResponse | { inspiration?: InspirationDetailResponse }
      >(`/inspirations/${encodeURIComponent(slug)}`, {
        headers: { "X-Locale": loc },
      });
      if (data && typeof data === "object" && "inspiration" in data) {
        return data.inspiration || null;
      }
      return (data as InspirationDetailResponse) || null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      return null;
    }
  }

  async getSpecialDates(
    locale?: string,
    filters?: SpecialDateFilters,
  ): Promise<SpecialDateItem[]> {
    const loc = locale || this.resolveLocale();
    const query = new URLSearchParams();
    query.set("locale", loc);
    if (filters?.country) query.set("country", filters.country);
    if (filters?.category) query.set("category", filters.category);
    if (filters?.q) query.set("q", filters.q);
    if (filters?.year) query.set("year", String(filters.year));
    if (filters?.page) query.set("page", String(filters.page));
    if (filters?.perPage) query.set("per_page", String(filters.perPage));

    const data = await this.request<
      SpecialDateItem[] | { data?: SpecialDateItem[] }
    >(`/special-dates?${query.toString()}`, {
      headers: { "X-Locale": loc, "Accept-Language": loc },
    });
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object" && Array.isArray(data.data)) {
      return data.data;
    }
    return [];
  }

  async getUpcomingSpecialDates(
    locale?: string,
    filters?: Pick<SpecialDateFilters, "country" | "category" | "limit">,
  ): Promise<SpecialDateItem[]> {
    const loc = locale || this.resolveLocale();
    const query = new URLSearchParams();
    query.set("locale", loc);
    if (filters?.country) query.set("country", filters.country);
    if (filters?.category) query.set("category", filters.category);
    if (filters?.limit) query.set("limit", String(filters.limit));

    const data = await this.request<
      SpecialDateItem[] | { data?: SpecialDateItem[] }
    >(`/special-dates/upcoming?${query.toString()}`, {
      headers: { "X-Locale": loc, "Accept-Language": loc },
    });
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object" && Array.isArray(data.data)) {
      return data.data;
    }
    return [];
  }

  async getSpecialDateBySlug(
    slug: string,
    locale?: string,
    country?: string,
  ): Promise<SpecialDateDetail | null> {
    const loc = locale || this.resolveLocale();
    const query = new URLSearchParams();
    query.set("locale", loc);
    if (country) query.set("country", country);

    try {
      const data = await this.request<
        SpecialDateDetail | { data?: SpecialDateDetail }
      >(`/special-dates/${encodeURIComponent(slug)}?${query.toString()}`, {
        headers: { "X-Locale": loc, "Accept-Language": loc },
      });
      if (data && typeof data === "object" && "data" in data && data.data) {
        return data.data;
      }
      return (data as SpecialDateDetail) || null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      return null;
    }
  }

  async updateReality(input: UpdateRealityInput): Promise<Letter> {
    const payload = {
      reveal_happiness: input.revealHappiness,
      reveal_anxiety: input.revealAnxiety,
      reveal_motivation: input.revealMotivation,
      opened_at: input.openedAt || new Date().toISOString(),
      is_wax_broken: input.isWaxBroken ?? true,
      predictions: input.predictions?.map((p) => ({
        id: p.id,
        reality: p.reality,
        matched: p.matched,
      })),
    };

    const data = await this.request<RawLetterResponse>(
      `/letters/${encodeURIComponent(input.id)}/predictions`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    return this.mapResponseToDomain(data);
  }

  async updateNote(id: string, note: string | null): Promise<Letter> {
    const data = await this.request<RawLetterResponse>(
      `/letters/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ letter: { note } }),
      },
    );

    return this.mapResponseToDomain(data);
  }

  async archive(id: string): Promise<Letter> {
    const data = await this.request<RawLetterResponse>(
      `/letters/${encodeURIComponent(id)}/archive`,
      {
        method: "POST",
      },
    );

    return this.mapResponseToDomain(data);
  }

  async restore(id: string): Promise<Letter> {
    const data = await this.request<RawLetterResponse>(
      `/letters/${encodeURIComponent(id)}/restore`,
      {
        method: "POST",
      },
    );

    return this.mapResponseToDomain(data);
  }

  async delete(id: string): Promise<void> {
    await this.request<void>(`/letters/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  async openLetter(id: string): Promise<Letter> {
    const data = await this.request<RawLetterResponse>(
      `/letters/${encodeURIComponent(id)}/open`,
      {
        method: "POST",
      },
    );

    return this.mapResponseToDomain(data);
  }

  async getSharedByToken(token: string): Promise<SharedLetter | null> {
    try {
      const data = await this.request<RawSharedLetterResponse>(
        `/shared-letters/${encodeURIComponent(token)}`,
        { method: "GET" },
        { unauthenticated: true },
      );
      return data ? this.mapSharedResponseToDomain(data) : null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      return null;
    }
  }

  async openSharedByToken(token: string): Promise<SharedLetter> {
    const data = await this.request<RawSharedLetterResponse>(
      `/shared-letters/${encodeURIComponent(token)}/open`,
      { method: "POST" },
      { unauthenticated: true },
    );
    return this.mapSharedResponseToDomain(data);
  }
}
