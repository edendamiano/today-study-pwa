import test from "node:test";
import assert from "node:assert/strict";
import {
  createBackup,
  getRecentDays,
  importBackupText,
  loadDays,
  saveDays
} from "./storage.js";
import { addTask, completeTask, createEmptyDay } from "./app-core.js";

test("saveDays and loadDays round-trip through a storage adapter", () => {
  const storage = createMemoryStorage();
  const day = addTask(createEmptyDay("2026-05-08"), "读书 25 分钟", "2026-05-08T09:00:00.000Z").day;

  saveDays({ "2026-05-08": day }, storage);
  const loaded = loadDays(storage);

  assert.equal(loaded["2026-05-08"].tasks[0].title, "读书 25 分钟");
});

test("getRecentDays returns seven calendar days ending today", () => {
  const todayAdded = addTask(createEmptyDay("2026-05-08"), "整理错题", "2026-05-08T09:00:00.000Z");
  const todayDone = completeTask(todayAdded.day, todayAdded.day.tasks[0].id, "2026-05-08T10:00:00.000Z").day;
  const days = {
    "2026-05-08": todayDone,
    "2026-05-06": addTask(createEmptyDay("2026-05-06"), "背单词", "2026-05-06T09:00:00.000Z").day
  };

  const recent = getRecentDays(days, "2026-05-08", 7);

  assert.equal(recent.length, 7);
  assert.equal(recent[0].dateKey, "2026-05-08");
  assert.equal(recent[0].stats.done, 1);
  assert.equal(recent[6].dateKey, "2026-05-02");
  assert.equal(recent[2].dateKey, "2026-05-06");
});

test("createBackup exports restorable JSON", () => {
  let day = createEmptyDay("2026-05-08");
  day = addTask(day, "看完一节课", "2026-05-08T09:00:00.000Z").day;
  const backup = createBackup({ "2026-05-08": day }, "2026-05-08T12:00:00.000Z");

  const imported = importBackupText(JSON.stringify(backup));

  assert.equal(backup.app, "today-study-pwa");
  assert.equal(backup.version, 1);
  assert.equal(imported.ok, true);
  assert.equal(imported.days["2026-05-08"].tasks[0].title, "看完一节课");
});

test("importBackupText rejects invalid backup text", () => {
  const result = importBackupText("{not json");

  assert.equal(result.ok, false);
  assert.equal(result.error, "invalid-json");
});

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
}
