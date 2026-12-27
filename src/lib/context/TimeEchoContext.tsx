"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  Letter,
  SharedLetter,
  CreateLetterInput,
  UpdateRealityInput,
  SupportedLanguage,
} from "@/types/timeecho";
import { ICapsuleRepository } from "@/lib/repositories/ICapsuleRepository";
import {
  HttpApiRepository,
  ApiError,
} from "@/lib/repositories/HttpApiRepository";
import { getTranslation } from "@/lib/i18n";
import { INITIAL_UNLOCKED_STAMP_IDS } from "@/components/stamps";
import { useAuth } from "@/lib/context/AuthContext";

const localeListeners = new Set<() => void>();

function subscribeLocale(callback: () => void) {
  localeListeners.add(callback);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", callback);
  }
  return () => {
    localeListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", callback);
    }
  };
}

function getLocaleSnapshot(): SupportedLanguage {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem("timeecho_locale");
    if (saved === "es" || saved === "en") {
      return saved;
    }
    const cookieMatch = document.cookie.match(
      /(?:^|;\s*)(?:timeecho_locale|NEXT_LOCALE)=([^;]+)/,
    );
    if (cookieMatch && (cookieMatch[1] === "es" || cookieMatch[1] === "en")) {
      return cookieMatch[1] as SupportedLanguage;
    }
    const htmlLang = document.documentElement.lang;
    if (htmlLang === "es" || htmlLang === "en") {
      return htmlLang;
    }
  }
  return "es";
}

const LAST_CREATED_LETTER_KEY = "timeecho_last_created_letter";
const lastCreatedLetterListeners = new Set<() => void>();
let lastCreatedLetterInitialized = false;
let lastCreatedLetterCacheValue: Letter | null = null;

function subscribeLastCreatedLetter(callback: () => void) {
  lastCreatedLetterListeners.add(callback);
  return () => {
    lastCreatedLetterListeners.delete(callback);
  };
}

function getLastCreatedLetterSnapshot(): Letter | null {
  if (typeof window === "undefined") return null;
  if (!lastCreatedLetterInitialized) {
    lastCreatedLetterInitialized = true;
    try {
      const raw = window.sessionStorage.getItem(LAST_CREATED_LETTER_KEY);
      if (raw) {
        lastCreatedLetterCacheValue = JSON.parse(raw) as Letter;
      }
    } catch {}
  }
  return lastCreatedLetterCacheValue;
}

function getLastCreatedLetterServerSnapshot(): Letter | null {
  return null;
}

function writeLastCreatedLetter(letter: Letter | null) {
  lastCreatedLetterInitialized = true;
  lastCreatedLetterCacheValue = letter;
  if (typeof window !== "undefined") {
    try {
      if (letter) {
        window.sessionStorage.setItem(
          LAST_CREATED_LETTER_KEY,
          JSON.stringify(letter),
        );
      } else {
        window.sessionStorage.removeItem(LAST_CREATED_LETTER_KEY);
      }
    } catch {}
  }
  lastCreatedLetterListeners.forEach((listener) => listener());
}

const UNLOCKED_STAMPS_KEY = "timeecho_unlocked_stamps";
const unlockedStampsListeners = new Set<() => void>();
let unlockedStampsInitialized = false;
let unlockedStampsCacheValue: string[] = INITIAL_UNLOCKED_STAMP_IDS;

function subscribeUnlockedStamps(callback: () => void) {
  unlockedStampsListeners.add(callback);
  return () => {
    unlockedStampsListeners.delete(callback);
  };
}

function getUnlockedStampsSnapshot(): string[] {
  if (typeof window === "undefined") return INITIAL_UNLOCKED_STAMP_IDS;
  if (!unlockedStampsInitialized) {
    unlockedStampsInitialized = true;
    try {
      const saved = window.localStorage.getItem(UNLOCKED_STAMPS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          unlockedStampsCacheValue = parsed;
        }
      }
    } catch {}
  }
  return unlockedStampsCacheValue;
}

function getUnlockedStampsServerSnapshot(): string[] {
  return INITIAL_UNLOCKED_STAMP_IDS;
}

function addUnlockedStamp(id: string) {
  const current = getUnlockedStampsSnapshot();
  if (current.includes(id)) return;
  const next = [...current, id];
  unlockedStampsCacheValue = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(UNLOCKED_STAMPS_KEY, JSON.stringify(next));
    } catch {}
  }
  unlockedStampsListeners.forEach((listener) => listener());
}

interface TimeEchoContextValue {
  capsules: Letter[];
  selfCapsules: Letter[];
  sentCapsules: Letter[];
  receivedCapsules: Letter[];
  isLoading: boolean;
  error: string | null;
  locale: SupportedLanguage;
  setLocale: (locale: SupportedLanguage) => void;
  toggleLocale: () => void;
  repository: ICapsuleRepository;
  refreshCapsules: () => Promise<void>;
  getCapsuleById: (id: string) => Letter | undefined;
  lastCreatedLetter: Letter | null;
  setLastCreatedLetter: (letter: Letter | null) => void;
  createCapsule: (input: CreateLetterInput) => Promise<Letter>;
  updateReality: (input: UpdateRealityInput) => Promise<Letter>;
  updateLetterNote: (id: string, note: string | null) => Promise<Letter>;
  openCapsule: (id: string) => Promise<Letter>;
  getSharedByToken: (token: string) => Promise<SharedLetter | null>;
  openSharedByToken: (token: string) => Promise<SharedLetter>;
  archiveCapsule: (id: string) => Promise<Letter>;
  restoreCapsule: (id: string) => Promise<Letter>;
  deleteCapsule: (id: string) => Promise<void>;
  breakWaxSeal: (id: string) => Promise<Letter>;
  resetVault: () => Promise<void>;
  unlockedStampIds: string[];
  unlockStamp: (id: string) => void;
  isStampUnlocked: (id: string) => boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const TimeEchoContext = createContext<TimeEchoContextValue | undefined>(
  undefined,
);

interface TimeEchoProviderProps {
  children: ReactNode;
  repository?: ICapsuleRepository;
  defaultLocale?: SupportedLanguage;
}

export function TimeEchoProvider({
  children,
  repository: customRepo,
  defaultLocale = "es",
}: TimeEchoProviderProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    () => defaultLocale,
  );

  const repository = useMemo<ICapsuleRepository>(
    () => customRepo || new HttpApiRepository({ getLocale: () => locale }),
    [customRepo, locale],
  );

  const [capsules, setCapsules] = useState<Letter[]>([]);
  const lastCreatedLetter = useSyncExternalStore(
    subscribeLastCreatedLetter,
    getLastCreatedLetterSnapshot,
    getLastCreatedLetterServerSnapshot,
  );
  const setLastCreatedLetter = useCallback((letter: Letter | null) => {
    writeLastCreatedLetter(letter);
  }, []);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = locale;
    if (typeof document !== "undefined") {
      document.cookie = `timeecho_locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
      document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    }
  }, [locale]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("timeecho_appearance");
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const setLocale = useCallback(
    (newLocale: SupportedLanguage) => {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("timeecho_locale", newLocale);
        document.cookie = `timeecho_locale=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
        document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = newLocale;
        localeListeners.forEach((listener) => listener());
        router.refresh();
      }
    },
    [router],
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "es" ? "en" : "es");
  }, [locale, setLocale]);

  const unlockedStampIds = useSyncExternalStore(
    subscribeUnlockedStamps,
    getUnlockedStampsSnapshot,
    getUnlockedStampsServerSnapshot,
  );

  const unlockStamp = useCallback((id: string) => {
    addUnlockedStamp(id);
  }, []);

  const isStampUnlocked = useCallback((id: string) => Boolean(id), []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      return getTranslation(locale, key, params);
    },
    [locale],
  );

  const refreshCapsules = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await repository.getAll();
      setCapsules(items);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setCapsules([]);
        return;
      }
      const msg =
        err instanceof Error ? err.message : t("common.errors.loadCapsules");
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [repository, t]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    if (!isAuthenticated) {
      Promise.resolve().then(() => {
        setCapsules([]);
        setIsLoading(false);
      });
      return;
    }

    let isMounted = true;

    repository
      .getAll()
      .then((items) => {
        if (isMounted) {
          setCapsules(items);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          if (err instanceof ApiError && err.status === 401) {
            setCapsules([]);
            setIsLoading(false);
            return;
          }
          const msg =
            err instanceof Error
              ? err.message
              : t("common.errors.loadCapsules");
          setError(msg);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [repository, isAuthenticated, isAuthLoading, t]);

  const getCapsuleById = useCallback(
    (id: string): Letter | undefined => {
      return capsules.find((c) => c.id === id);
    },
    [capsules],
  );

  const createCapsule = useCallback(
    async (input: CreateLetterInput): Promise<Letter> => {
      setError(null);
      try {
        const created = await repository.create(input);
        if (input.stampId) {
          unlockStamp(input.stampId);
        }
        setCapsules((prev) => [created, ...prev]);
        setLastCreatedLetter(created);
        return created;
      } catch (err) {
        const isTechnical =
          (err instanceof ApiError &&
            (err.status >= 500 ||
              err.code === "internal_error" ||
              err.code === "service_unavailable")) ||
          err instanceof TypeError ||
          (err instanceof Error &&
            /unknown attribute|internal server error|failed to fetch/i.test(
              err.message,
            ));
        const msg = isTechnical
          ? t("composer.errors.sealError")
          : err instanceof Error
            ? err.message
            : t("composer.errors.sealError");
        setError(msg);
        throw err;
      }
    },
    [repository, unlockStamp, setLastCreatedLetter, t],
  );

  const updateReality = useCallback(
    async (input: UpdateRealityInput): Promise<Letter> => {
      setError(null);
      try {
        const updated = await repository.updateReality(input);
        setCapsules((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : t("common.errors.updateReality");
        setError(msg);
        throw err;
      }
    },
    [repository, t],
  );

  const updateLetterNote = useCallback(
    async (id: string, note: string | null): Promise<Letter> => {
      if (!repository.updateNote) {
        throw new Error("Note updates are not supported by this repository.");
      }
      setError(null);
      try {
        const updated = await repository.updateNote(id, note);
        setCapsules((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : t("noteFromToday.saveError");
        setError(msg);
        throw err;
      }
    },
    [repository, t],
  );

  const archiveCapsule = useCallback(
    async (id: string): Promise<Letter> => {
      setError(null);
      try {
        const updated = await repository.archive(id);
        setCapsules((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : t("common.errors.archiveCapsule");
        setError(msg);
        throw err;
      }
    },
    [repository, t],
  );

  const restoreCapsule = useCallback(
    async (id: string): Promise<Letter> => {
      setError(null);
      try {
        const updated = await repository.restore(id);
        setCapsules((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : t("common.errors.restoreCapsule");
        setError(msg);
        throw err;
      }
    },
    [repository, t],
  );

  const deleteCapsule = useCallback(
    async (id: string): Promise<void> => {
      setError(null);
      try {
        await repository.delete(id);
        setCapsules((prev) => prev.filter((item) => item.id !== id));
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : t("common.errors.deleteCapsule");
        setError(msg);
        throw err;
      }
    },
    [repository, t],
  );

  const breakWaxSeal = useCallback(
    async (id: string): Promise<Letter> => {
      return updateReality({
        id,
        isWaxBroken: true,
        openedAt: new Date().toISOString(),
      });
    },
    [updateReality],
  );

  const openCapsule = useCallback(
    async (id: string): Promise<Letter> => {
      if (!repository.openLetter) {
        return breakWaxSeal(id);
      }
      setError(null);
      try {
        const updated = await repository.openLetter(id);
        setCapsules((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : t("common.errors.updateReality");
        setError(msg);
        throw err;
      }
    },
    [repository, breakWaxSeal, t],
  );

  const getSharedByToken = useCallback(
    async (token: string): Promise<SharedLetter | null> => {
      if (!repository.getSharedByToken) return null;
      return repository.getSharedByToken(token);
    },
    [repository],
  );

  const openSharedByToken = useCallback(
    async (token: string): Promise<SharedLetter> => {
      if (!repository.openSharedByToken) {
        throw new Error("Shared letter opening is not supported.");
      }
      return repository.openSharedByToken(token);
    },
    [repository],
  );

  const selfCapsules = useMemo(
    () => capsules.filter((c) => !c.isRecipientLetter),
    [capsules],
  );

  const sentCapsules = useMemo(
    () =>
      capsules.filter(
        (c) => Boolean(c.isRecipientLetter) && c.viewerRole !== "recipient",
      ),
    [capsules],
  );

  const receivedCapsules = useMemo(
    () =>
      capsules.filter(
        (c) => Boolean(c.isRecipientLetter) && c.viewerRole === "recipient",
      ),
    [capsules],
  );

  const resetVault = useCallback(async () => {
    setCapsules([]);
  }, []);

  const value = useMemo<TimeEchoContextValue>(
    () => ({
      capsules,
      selfCapsules,
      sentCapsules,
      receivedCapsules,
      isLoading,
      error,
      locale,
      setLocale,
      toggleLocale,
      repository,
      refreshCapsules,
      getCapsuleById,
      lastCreatedLetter,
      setLastCreatedLetter,
      createCapsule,
      updateReality,
      updateLetterNote,
      openCapsule,
      getSharedByToken,
      openSharedByToken,
      archiveCapsule,
      restoreCapsule,
      deleteCapsule,
      breakWaxSeal,
      resetVault,
      unlockedStampIds,
      unlockStamp,
      isStampUnlocked,
      t,
    }),
    [
      capsules,
      selfCapsules,
      sentCapsules,
      receivedCapsules,
      isLoading,
      error,
      locale,
      setLocale,
      toggleLocale,
      repository,
      refreshCapsules,
      getCapsuleById,
      lastCreatedLetter,
      setLastCreatedLetter,
      createCapsule,
      updateReality,
      updateLetterNote,
      openCapsule,
      getSharedByToken,
      openSharedByToken,
      archiveCapsule,
      restoreCapsule,
      deleteCapsule,
      breakWaxSeal,
      resetVault,
      unlockedStampIds,
      unlockStamp,
      isStampUnlocked,
      t,
    ],
  );

  return (
    <TimeEchoContext.Provider value={value}>
      {children}
    </TimeEchoContext.Provider>
  );
}

export function useTimeEcho(): TimeEchoContextValue {
  const context = useContext(TimeEchoContext);
  if (!context) {
    throw new Error("useTimeEcho must be used within a <TimeEchoProvider>");
  }
  return context;
}
