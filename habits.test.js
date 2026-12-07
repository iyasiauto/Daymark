import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { currentStreak, dateKey, toggleCompletion, weekDates, weeklyCompleted } from "./habits.js";

test("the page provides every DOM target used by the app", () => {
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");
  for (const [, id] of app.matchAll(/el\("([^"]+)"\)/g)) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /href="styles\.css"/);
  assert.match(html, /src="app\.js"/);
  assert.match(html, /id="theme-select"/);
  assert.match(app, /daymark-theme-v1/);
  assert.match(app, /dataset\.theme/);
});

test("date keys use local calendar dates and weeks start Monday", () => {
  const wednesday = new Date(2026, 11, 9, 12);
  assert.equal(dateKey(wednesday), "2026-12-09");
  assert.deepEqual(weekDates(wednesday).map(dateKey), ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
});

test("streak counts back from today or yesterday when today is not checked in", () => {
  const today = new Date(2026, 11, 9, 12);
  assert.equal(currentStreak(["2026-12-07", "2026-12-08", "2026-12-09"], today), 3);
  assert.equal(currentStreak(["2026-12-07", "2026-12-08"], today), 2);
  assert.equal(currentStreak(["2026-12-07", "2026-12-09"], today), 1);
  assert.equal(currentStreak([], today), 0);
});

test("completion toggles today without mutating the original habit", () => {
  const habit = { completions: ["2026-12-08"] };
  assert.deepEqual(toggleCompletion(habit, "2026-12-09").completions, ["2026-12-08", "2026-12-09"]);
  assert.deepEqual(toggleCompletion({ ...habit, completions: ["2026-12-08", "2026-12-09"] }, "2026-12-09").completions, ["2026-12-08"]);
  assert.deepEqual(habit.completions, ["2026-12-08"]);
});

test("weekly count includes only completion dates inside this week", () => {
  const dates = weekDates(new Date(2026, 11, 9, 12));
  const habits = [{ completions: ["2026-12-06", "2026-12-07", "2026-12-09"] }, { completions: ["2026-12-13", "2026-12-14"] }];
  assert.equal(weeklyCompleted(habits, dates), 3);
});
