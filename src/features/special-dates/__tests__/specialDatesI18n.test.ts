import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, val]) => {
    const full = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      return flattenKeys(val as Record<string, unknown>, full);
    }
    return [full];
  });
}

test("specialDates i18n keys are symmetric and non-empty in en.json and es.json", () => {
  const en = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "src/lib/i18n/en.json"), "utf8"),
  ) as { specialDates: Record<string, unknown> };
  const es = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "src/lib/i18n/es.json"), "utf8"),
  ) as { specialDates: Record<string, unknown> };

  assert.ok(en.specialDates, "en.json should define specialDates");
  assert.ok(es.specialDates, "es.json should define specialDates");

  const enKeys = flattenKeys(en.specialDates).sort();
  const esKeys = flattenKeys(es.specialDates).sort();
  assert.deepEqual(enKeys, esKeys);
  assert.ok(enKeys.length >= 25);
});
