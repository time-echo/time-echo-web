import test from "node:test";
import assert from "node:assert/strict";
import {
  buildQuestionAnswerSubmissions,
  getInitialDraftForQuestions,
} from "../questionAnswers";
import type { SpecialDateQuestion } from "@/types/timeecho";

const SAMPLE_QUESTIONS: SpecialDateQuestion[] = [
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

test("getInitialDraftForQuestions initializes defaults without overwriting existing values", () => {
  const drafts = getInitialDraftForQuestions(SAMPLE_QUESTIONS, {
    table: "Family",
  });
  assert.equal(drafts.table, "Family");
  assert.deepEqual(drafts.traditions, []);
  assert.equal(drafts.scale, undefined);
  assert.equal(drafts.memory, "");
});

test("buildQuestionAnswerSubmissions normalizes all 5 types and skips unanswered questions", () => {
  const submissions = buildQuestionAnswerSubmissions(SAMPLE_QUESTIONS, {
    table: "  Mom & Dad  ",
    mood: "warm",
    traditions: ["meal", "notes", "morning", "invalid"],
    scale: 4,
    memory: "   ",
  });

  assert.deepEqual(submissions, [
    { questionSlug: "table", value: "Mom & Dad" },
    { questionSlug: "mood", value: "warm" },
    { questionSlug: "traditions", value: ["meal", "notes"] },
    { questionSlug: "scale", value: 4 },
  ]);
});

test("buildQuestionAnswerSubmissions skips scale question when not modified", () => {
  const drafts = getInitialDraftForQuestions(SAMPLE_QUESTIONS);
  const submissions = buildQuestionAnswerSubmissions(SAMPLE_QUESTIONS, drafts);

  assert.deepEqual(submissions, []);

  const submissionsFromEmpty = buildQuestionAnswerSubmissions(
    SAMPLE_QUESTIONS,
    {},
  );
  assert.deepEqual(submissionsFromEmpty, []);
});
