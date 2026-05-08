import { createEmptyDay, getDayStats, hydrateDay, serializeDay } from "./app-core.js";

export const STORAGE_KEY = "today-study-pwa:v2:days";
export const BACKUP_APP = "today-study-pwa";
export const BACKUP_VERSION = 1;

export function loadDays(storage = globalThis.localStorage) {
  if (!storage) {
    return {};
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);
    return normalizeDays(parsed.days ?? parsed);
  } catch {
    return {};
  }
}

export function saveDays(days, storage = globalThis.localStorage) {
  if (!storage) {
    return;
  }

  const payload = {
    version: 2,
    updatedAt: new Date().toISOString(),
    days: normalizeDays(days)
  };

  storage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function getDay(days, dateKey) {
  return days[dateKey] ?? createEmptyDay(dateKey);
}

export function putDay(days, day) {
  return {
    ...days,
    [day.dateKey]: hydrateDay(serializeDay(day), day.dateKey)
  };
}

export function getRecentDays(days, todayKey, count = 7) {
  const today = parseLocalDate(todayKey);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - index);
    const dateKey = formatLocalDate(date);
    const day = getDay(days, dateKey);
    return {
      ...day,
      stats: getDayStats(day)
    };
  });
}

export function createBackup(days, exportedAt = new Date().toISOString()) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt,
    days: normalizeDays(days)
  };
}

export function importBackupText(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error: "invalid-json",
      days: {}
    };
  }

  if (!parsed || parsed.app !== BACKUP_APP || parsed.version !== BACKUP_VERSION) {
    return {
      ok: false,
      error: "unsupported-backup",
      days: {}
    };
  }

  const days = normalizeDays(parsed.days);
  if (Object.keys(days).length === 0) {
    return {
      ok: false,
      error: "empty-backup",
      days: {}
    };
  }

  return {
    ok: true,
    days
  };
}

export function normalizeDays(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value)
      .map(([dateKey, day]) => [dateKey, hydrateDay(JSON.stringify(day), dateKey)])
      .filter(([, day]) => day.tasks.length > 0)
      .sort(([a], [b]) => b.localeCompare(a))
  );
}

function parseLocalDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
