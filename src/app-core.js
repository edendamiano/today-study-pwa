export function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createEmptyDay(dateKey = getTodayKey()) {
  return {
    dateKey,
    tasks: []
  };
}

export function addTask(day, rawTitle, now = new Date().toISOString()) {
  const title = String(rawTitle ?? "").trim();

  if (!title) {
    return {
      ok: false,
      error: "empty-title",
      day
    };
  }

  const task = {
    id: createTaskId(title, now),
    title,
    status: "active",
    createdAt: now,
    completedAt: null
  };

  return {
    ok: true,
    day: {
      ...day,
      tasks: [task, ...day.tasks]
    },
    task
  };
}

export function completeTask(day, taskId, now = new Date().toISOString()) {
  let changed = false;
  const tasks = day.tasks.map((task) => {
    if (task.id !== taskId || task.status === "done") {
      return task;
    }

    changed = true;
    return {
      ...task,
      status: "done",
      completedAt: now
    };
  });

  return {
    ok: changed,
    day: changed ? { ...day, tasks } : day
  };
}

export function reopenTask(day, taskId) {
  let changed = false;
  const tasks = day.tasks.map((task) => {
    if (task.id !== taskId || task.status !== "done") {
      return task;
    }

    changed = true;
    return {
      ...task,
      status: "active",
      completedAt: null
    };
  });

  return {
    ok: changed,
    day: changed ? { ...day, tasks } : day
  };
}

export function removeTask(day, taskId) {
  const tasks = day.tasks.filter((task) => task.id !== taskId);

  return {
    ok: tasks.length !== day.tasks.length,
    day: tasks.length !== day.tasks.length ? { ...day, tasks } : day
  };
}

export function getDayStats(day) {
  const total = day.tasks.length;
  const done = day.tasks.filter((task) => task.status === "done").length;
  const active = total - done;

  return {
    total,
    active,
    done,
    progress: total === 0 ? 0 : Math.round((done / total) * 100)
  };
}

export function hydrateDay(rawJson, expectedDateKey = getTodayKey()) {
  if (!rawJson) {
    return createEmptyDay(expectedDateKey);
  }

  try {
    const parsed = JSON.parse(rawJson);
    if (!isPlainObject(parsed) || parsed.dateKey !== expectedDateKey || !Array.isArray(parsed.tasks)) {
      return createEmptyDay(expectedDateKey);
    }

    return {
      dateKey: expectedDateKey,
      tasks: parsed.tasks
        .filter(isPlainObject)
        .map(normalizeTask)
        .filter(Boolean)
    };
  } catch {
    return createEmptyDay(expectedDateKey);
  }
}

export function serializeDay(day) {
  return JSON.stringify({
    dateKey: day.dateKey,
    tasks: day.tasks.map(normalizeTask).filter(Boolean)
  });
}

function createTaskId(title, now) {
  const seed = `${now}-${title}-${Math.random().toString(36).slice(2, 8)}`;

  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `task-${hash(seed)}`;
}

function hash(value) {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) {
    result = (result << 5) - result + value.charCodeAt(i);
    result |= 0;
  }
  return Math.abs(result).toString(36);
}

function normalizeTask(task) {
  const id = String(task.id ?? "").trim();
  const title = String(task.title ?? "").trim();
  const status = task.status === "done" ? "done" : "active";

  if (!id || !title) {
    return null;
  }

  return {
    id,
    title,
    status,
    createdAt: typeof task.createdAt === "string" ? task.createdAt : new Date().toISOString(),
    completedAt: status === "done" && typeof task.completedAt === "string" ? task.completedAt : null
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
