import test from "node:test";
import assert from "node:assert/strict";
import {
  addTask,
  completeTask,
  createEmptyDay,
  getDayStats,
  getTodayKey,
  hydrateDay,
  removeTask
} from "./app-core.js";

test("addTask trims text and adds a new active learning item first", () => {
  const day = createEmptyDay("2026-05-08");
  const result = addTask(day, "  看完线代第三节  ", "2026-05-08T09:30:00.000Z");

  assert.equal(result.ok, true);
  assert.equal(result.day.tasks.length, 1);
  assert.equal(result.day.tasks[0].title, "看完线代第三节");
  assert.equal(result.day.tasks[0].status, "active");
  assert.equal(result.day.tasks[0].createdAt, "2026-05-08T09:30:00.000Z");
});

test("addTask rejects blank text without changing the day", () => {
  const day = createEmptyDay("2026-05-08");
  const result = addTask(day, "   ", "2026-05-08T09:30:00.000Z");

  assert.equal(result.ok, false);
  assert.equal(result.error, "empty-title");
  assert.deepEqual(result.day, day);
});

test("completeTask marks an active item done and updates stats", () => {
  const added = addTask(createEmptyDay("2026-05-08"), "整理英语错题", "2026-05-08T09:00:00.000Z");
  const taskId = added.day.tasks[0].id;

  const completed = completeTask(added.day, taskId, "2026-05-08T10:00:00.000Z");
  const stats = getDayStats(completed.day);

  assert.equal(completed.ok, true);
  assert.equal(completed.day.tasks[0].status, "done");
  assert.equal(completed.day.tasks[0].completedAt, "2026-05-08T10:00:00.000Z");
  assert.deepEqual(stats, {
    total: 1,
    active: 0,
    done: 1,
    progress: 100
  });
});

test("removeTask deletes only the selected item", () => {
  let day = createEmptyDay("2026-05-08");
  day = addTask(day, "读论文摘要", "2026-05-08T09:00:00.000Z").day;
  day = addTask(day, "背单词20个", "2026-05-08T09:05:00.000Z").day;

  const keptId = day.tasks[0].id;
  const removedId = day.tasks[1].id;
  const result = removeTask(day, removedId);

  assert.equal(result.ok, true);
  assert.equal(result.day.tasks.length, 1);
  assert.equal(result.day.tasks[0].id, keptId);
});

test("hydrateDay ignores malformed or stale local data", () => {
  const malformed = hydrateDay("{not json", "2026-05-08");
  const stale = hydrateDay(JSON.stringify(createEmptyDay("2026-05-07")), "2026-05-08");

  assert.deepEqual(malformed, createEmptyDay("2026-05-08"));
  assert.deepEqual(stale, createEmptyDay("2026-05-08"));
});

test("getTodayKey formats a local date as yyyy-mm-dd", () => {
  const date = new Date(2026, 4, 8, 23, 59, 0);

  assert.equal(getTodayKey(date), "2026-05-08");
});
