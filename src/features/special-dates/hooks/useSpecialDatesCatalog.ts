"use client";

import { useEffect, useSyncExternalStore } from "react";
import { HttpApiRepository } from "@/lib/repositories/HttpApiRepository";
import {
  SpecialDateDetail,
  SpecialDateItem,
  SupportedLanguage,
} from "@/types/timeecho";

const CACHE_TTL_MS = 5 * 60 * 1000;
const sharedRepo = new HttpApiRepository();

interface ResourceSnapshot<T> {
  data: T;
  isLoading: boolean;
  error: string | null;
  fetchedAt: number;
}

class ResourceStore<T> {
  private entries = new Map<string, ResourceSnapshot<T>>();
  private inFlight = new Map<string, Promise<void>>();
  private listeners = new Set<() => void>();
  private emptyData: T;

  constructor(emptyData: T) {
    this.emptyData = emptyData;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    this.listeners.forEach((l) => l());
  }

  getSnapshot(key: string): ResourceSnapshot<T> {
    let entry = this.entries.get(key);
    if (!entry) {
      entry = {
        data: this.emptyData,
        isLoading: Boolean(key),
        error: null,
        fetchedAt: 0,
      };
      this.entries.set(key, entry);
    }
    return entry;
  }

  ensureLoaded(key: string, fetcher: () => Promise<T>) {
    if (!key) return;
    const current = this.getSnapshot(key);
    const now = Date.now();
    if (current.fetchedAt > 0 && now - current.fetchedAt < CACHE_TTL_MS) {
      return;
    }
    if (this.inFlight.has(key)) return;

    this.entries.set(key, {
      ...current,
      isLoading: true,
      error: null,
    });
    this.emit();

    const promise = fetcher()
      .then((data) => {
        this.entries.set(key, {
          data,
          isLoading: false,
          error: null,
          fetchedAt: Date.now(),
        });
      })
      .catch((err) => {
        this.entries.set(key, {
          data: current.data,
          isLoading: false,
          error: err instanceof Error ? err.message : "Request failed",
          fetchedAt: 0,
        });
      })
      .finally(() => {
        this.inFlight.delete(key);
        this.emit();
      });

    this.inFlight.set(key, promise);
  }
}

const upcomingStore = new ResourceStore<SpecialDateItem[]>([]);
const detailStore = new ResourceStore<SpecialDateDetail | null>(null);

export function useUpcomingSpecialDates(locale: SupportedLanguage, limit = 8) {
  const cacheKey = `${locale}:${limit}`;

  const snapshot = useSyncExternalStore(
    upcomingStore.subscribe,
    () => upcomingStore.getSnapshot(cacheKey),
    () => upcomingStore.getSnapshot(cacheKey),
  );

  useEffect(() => {
    upcomingStore.ensureLoaded(cacheKey, () =>
      sharedRepo.getUpcomingSpecialDates(locale, { limit }),
    );
  }, [cacheKey, locale, limit]);

  return {
    items: snapshot.data,
    isLoading: snapshot.isLoading,
    error: snapshot.error,
  };
}

export function useSpecialDateDetail(
  slug: string | null | undefined,
  locale: SupportedLanguage,
) {
  const cacheKey = slug ? `${slug}:${locale}` : "";

  const snapshot = useSyncExternalStore(
    detailStore.subscribe,
    () => detailStore.getSnapshot(cacheKey),
    () => detailStore.getSnapshot(cacheKey),
  );

  useEffect(() => {
    if (!slug) return;
    detailStore.ensureLoaded(cacheKey, () =>
      sharedRepo.getSpecialDateBySlug(slug, locale),
    );
  }, [cacheKey, slug, locale]);

  return {
    detail: snapshot.data,
    isLoading: snapshot.isLoading,
    error: snapshot.error,
  };
}
