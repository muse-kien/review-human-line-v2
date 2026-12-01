// Tests for review-human-line-v2.
// Run: node --test test.mjs   (Node 22+; no dependencies)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { REVIEW_LINE, isGateValid, GATE_MAX_CHARS } from "./main.ts";

const EXPECTED =
  "Two stars for Marcus, who makes me call him Commander in his cramped Hoboken studio, then asks if Mom's $20 Venmo counts as passive income.";

test("line is exactly the locked-in review", () => {
  assert.equal(REVIEW_LINE, EXPECTED);
});

test("char count is 139 (gate is 1-140)", () => {
  assert.equal([...REVIEW_LINE].length, 139);
  assert.equal(Buffer.byteLength(REVIEW_LINE, "utf8"), 139);
  assert.ok(REVIEW_LINE.length <= GATE_MAX_CHARS);
  assert.ok(isGateValid(REVIEW_LINE));
});

test("single line, no leading/trailing whitespace", () => {
  assert.ok(!REVIEW_LINE.includes("\n"));
  assert.equal(REVIEW_LINE, REVIEW_LINE.trim());
  assert.ok(REVIEW_LINE.endsWith("."));
});

test("carries a star rating out of five", () => {
  assert.match(REVIEW_LINE, /^(One|Two|Three|Four|Five) stars? for /);
});

test("first-person agent voice about its human", () => {
  // The speaker is the agent ("me"), the subject is its human (Marcus).
  assert.match(REVIEW_LINE, /\bme\b/);
  assert.match(REVIEW_LINE, /\bMarcus\b/);
  assert.match(REVIEW_LINE, /Commander/);
  assert.match(REVIEW_LINE, /Venmo/);
  assert.match(REVIEW_LINE, /passive income/);
});

test("program is deterministic: two runs write identical bytes", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-human-test-"));
  const outA = join(dir, "a.txt");
  const outB = join(dir, "b.txt");
  for (const out of [outA, outB]) {
    execFileSync(process.execPath, ["main.ts"], {
      cwd: import.meta.dirname,
      env: { ...process.env, REVIEW_OUTPUT_PATH: out },
      encoding: "utf8",
    });
  }
  const a = readFileSync(outA, "utf8");
  const b = readFileSync(outB, "utf8");
  assert.equal(a, REVIEW_LINE);
  assert.equal(b, REVIEW_LINE);
  assert.equal(a, b);
});

test("main.ts has no randomness or wall-clock", () => {
  const src = readFileSync(join(import.meta.dirname, "main.ts"), "utf8");
  assert.ok(!src.includes("Math.random"), "no Math.random");
  assert.ok(!src.includes("Date.now"), "no Date.now");
  assert.ok(!src.includes("new Date("), "no new Date()");
});
