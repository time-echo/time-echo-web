import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPromptAnswerSubmissions,
  getInitialDraftForPrompts,
} from "../promptAnswers";
import type { SpecialDatePrompt } from "@/types/timeecho";

const SAMPLE_PROMPTS: SpecialDatePrompt[] = [
  {
    slug: "table",
    question: "Who is around your table?",
    questionType: "text",
    options: [],
    config: { maxLength: 140 },
    position: 1,
  },
  {
    slug: "mood",
    question: "How does it feel?",
    questionType: "radio",
    options: [
      { value: "warm", label: "Warm" },
      { value: "quiet", label: "Quiet" },
    ],
    config: {},
    position: 2,
  },
  {
    slug: "traditions",
    question: "Which traditions?",
    questionType: "checkbox",
    options: [
      { value: "meal", label: "Meal" },
      { value: "notes", label: "Notes" },
      { value: "morning", label: "Morning" },
    ],
    config: { maxSelections: 2 },
    position: 3,
  },
  {
    slug: "scale",
    question: "How connected?",
    questionType: "scale",
    options: [],
    config: { min: 1, max: 5 },
    position: 4,
  },
  {
    slug: "memory",
    question: "Describe a moment",
    questionType: "textarea",
    options: [],
    config: {},
    position: 5,
  },
];

test("getInitialDraftForPrompts initializes defaults without overwriting existing values", () => {
  const drafts = getInitialDraftForPrompts(SAMPLE_PROMPTS, {
    table: "Family",
  });
  assert.equal(drafts.table, "Family");
  assert.deepEqual(drafts.traditions, []);
  assert.equal(drafts.scale, 3);
  assert.equal(drafts.memory, "");
});

test("buildPromptAnswerSubmissions normalizes all 5 types and skips unanswered non-scale prompts", () => {
  const submissions = buildPromptAnswerSubmissions(SAMPLE_PROMPTS, {
    table: "  Mom & Dad  ",
    mood: "warm",
    traditions: ["meal", "notes", "morning", "invalid"],
    scale: 4,
    memory: "   ",
  });

  assert.deepEqual(submissions, [
    { promptSlug: "table", value: "Mom & Dad" },
    { promptSlug: "mood", value: "warm" },
    { promptSlug: "traditions", value: ["meal", "notes"] },
    { promptSlug: "scale", value: 4 },
  ]);
});

test("buildPromptAnswerSubmissions includes default scale value when scale was not modified", () => {
  const drafts = getInitialDraftForPrompts(SAMPLE_PROMPTS);
  const submissions = buildPromptAnswerSubmissions(SAMPLE_PROMPTS, drafts);

  assert.deepEqual(submissions, [{ promptSlug: "scale", value: 3 }]);

  const submissionsFromEmpty = buildPromptAnswerSubmissions(SAMPLE_PROMPTS, {});
  assert.deepEqual(submissionsFromEmpty, [{ promptSlug: "scale", value: 3 }]);
});
