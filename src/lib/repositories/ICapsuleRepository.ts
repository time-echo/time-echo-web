import {
  Letter,
  SharedLetter,
  CreateLetterInput,
  UpdateRealityInput,
  StampCategoryResponse,
  StampItemResponse,
  StampDetailResponse,
  StampFilters,
  InspirationItemResponse,
  InspirationDetailResponse,
  InspirationFilters,
  SpecialDateItem,
  SpecialDateDetail,
  SpecialDateFilters,
} from "@/types/timeecho";

export interface ICapsuleRepository {
  getAll(params?: {
    status?: string;
    box?: string;
    page?: number;
    perPage?: number;
  }): Promise<Letter[]>;
  getById(id: string): Promise<Letter | null>;
  create(input: CreateLetterInput): Promise<Letter>;
  updateReality(input: UpdateRealityInput): Promise<Letter>;
  updateNote?(id: string, note: string | null): Promise<Letter>;
  openLetter?(id: string): Promise<Letter>;
  getSharedByToken?(token: string): Promise<SharedLetter | null>;
  openSharedByToken?(token: string): Promise<SharedLetter>;
  archive(id: string): Promise<Letter>;
  restore(id: string): Promise<Letter>;
  delete(id: string): Promise<void>;
  getStamps?(
    locale?: string,
    filters?: StampFilters,
  ): Promise<StampItemResponse[]>;
  getStampCategories?(locale?: string): Promise<StampCategoryResponse[]>;
  getStampBySlug?(
    slug: string,
    locale?: string,
  ): Promise<StampDetailResponse | null>;
  getInspirations?(
    locale?: string,
    filters?: InspirationFilters,
  ): Promise<InspirationItemResponse[]>;
  getInspirationBySlug?(
    slug: string,
    locale?: string,
  ): Promise<InspirationDetailResponse | null>;
  getSpecialDates?(
    locale?: string,
    filters?: SpecialDateFilters,
  ): Promise<SpecialDateItem[]>;
  getUpcomingSpecialDates?(
    locale?: string,
    filters?: Pick<SpecialDateFilters, "country" | "category" | "limit">,
  ): Promise<SpecialDateItem[]>;
  getSpecialDateBySlug?(
    slug: string,
    locale?: string,
    country?: string,
  ): Promise<SpecialDateDetail | null>;
}
