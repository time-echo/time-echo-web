import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTranslator } from "next-intl";
import {
  PENDING_LETTER_DRAFT_STORAGE_KEY,
  PENDING_LETTER_DRAFT_TTL_MS,
  clearPendingLetterDraft,
  getPendingDraftRedirectPath,
  loadPendingLetterDraft,
  savePendingLetterDraft,
} from "../pendingLetterDraft";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function withMockWindow(fn: () => void) {
  const originalWindow = globalThis.window;
  const localStorage = createMemoryStorage();
  Object.defineProperty(globalThis, "window", {
    value: { localStorage },
    configurable: true,
    writable: true,
  });
  try {
    fn();
  } finally {
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
  }
}

test("recipient.success.description formats cleanly in next-intl without errors in EN and ES", () => {
  const en = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "src/lib/i18n/en.json"), "utf8"),
  );
  const es = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "src/lib/i18n/es.json"), "utf8"),
  );

  for (const [locale, messages] of [
    ["en", en],
    ["es", es],
  ] as const) {
    const errors: unknown[] = [];
    const translator = createTranslator({
      locale,
      messages,
      onError: (err) => errors.push(err),
    });

    const rendered = translator("recipient.success.description", {
      name: "Sofia",
    });

    assert.equal(errors.length, 0, `${locale} should format with zero errors`);
    assert.notEqual(rendered, "recipient.success.description");
    assert.ok(rendered.includes("Sofia"));
    assert.ok(!rendered.includes("<strong>"));
  }
});

test("savePendingLetterDraft and loadPendingLetterDraft preserve recipient details and filter by source/slug", () => {
  withMockWindow(() => {
    const now = 1_700_000_000_000;
    savePendingLetterDraft(
      {
        source: "landing",
        recipientMode: "other",
        content:
          "Dear Sofia, remember this afternoon when we planned our trip.",
        recipientName: "Sofia",
        recipientEmail: "sofia@example.com",
        senderName: "Alex",
        scheduledAt: "2027-06-15",
        horizonPreset: "custom",
        selectedHorizonDays: 0,
        showCustomDate: true,
        stampId: "rose-wax",
        selectedPromptId: "prompt-1",
      },
      now,
    );

    const loaded = loadPendingLetterDraft({ source: "landing" }, now + 5_000);
    assert.ok(loaded);
    assert.equal(loaded.recipientMode, "other");
    assert.equal(loaded.recipientName, "Sofia");
    assert.equal(loaded.recipientEmail, "sofia@example.com");
    assert.equal(loaded.senderName, "Alex");
    assert.equal(loaded.stampId, "rose-wax");
    assert.equal(loaded.scheduledAt, "2027-06-15");
    assert.equal(getPendingDraftRedirectPath(loaded), "/");

    assert.equal(
      loadPendingLetterDraft(
        { source: "special_date", specialDateSlug: "christmas" },
        now + 5_000,
      ),
      null,
    );

    clearPendingLetterDraft();
    assert.equal(loadPendingLetterDraft(undefined, now + 5_000), null);
  });
});

test("loadPendingLetterDraft preserves special date question drafts and expires stale drafts", () => {
  withMockWindow(() => {
    const now = 1_700_000_000_000;
    savePendingLetterDraft(
      {
        source: "special_date",
        specialDateSlug: "graduation-season",
        recipientMode: "other",
        content: "Proud of how far you have come since graduation day.",
        recipientName: "Maya",
        recipientEmail: "maya@example.com",
        senderName: "Sam",
        scheduledAt: "2027-05-20",
        horizonPreset: "custom",
        showCustomDate: true,
        questionDrafts: { "favorite-memory": "Late night library talks" },
      },
      now,
    );

    const matched = loadPendingLetterDraft(
      { source: "special_date", specialDateSlug: "graduation-season" },
      now + 10_000,
    );
    assert.ok(matched);
    assert.equal(
      getPendingDraftRedirectPath(matched),
      "/special-dates/graduation-season",
    );
    assert.deepEqual(matched.questionDrafts, {
      "favorite-memory": "Late night library talks",
    });

    assert.equal(
      loadPendingLetterDraft(
        { source: "special_date", specialDateSlug: "christmas" },
        now + 10_000,
      ),
      null,
    );

    const expired = loadPendingLetterDraft(
      { source: "special_date", specialDateSlug: "graduation-season" },
      now + PENDING_LETTER_DRAFT_TTL_MS + 1,
    );
    assert.equal(expired, null);
    assert.equal(
      window.localStorage.getItem(PENDING_LETTER_DRAFT_STORAGE_KEY),
      null,
    );
  });
});
