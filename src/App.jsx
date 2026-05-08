import { useEffect, useMemo, useRef, useState } from "react";
import {
  addTask,
  completeTask,
  createEmptyDay,
  getDayStats,
  getTodayKey,
  removeTask,
  reopenTask
} from "./app-core.js";
import {
  createBackup,
  getDay,
  getRecentDays,
  importBackupText,
  loadDays,
  putDay,
  saveDays
} from "./storage.js";

const quickPicks = ["读书 25 分钟", "复习错题 3 道", "整理一个不懂的问题"];

export default function App() {
  const todayKey = getTodayKey();
  const inputRef = useRef(null);
  const importRef = useRef(null);
  const [draft, setDraft] = useState("");
  const [days, setDays] = useState(() => loadDays());
  const [status, setStatus] = useState("打开就写，不用先想清楚完整计划。");

  const today = getDay(days, todayKey);
  const activeTasks = today.tasks.filter((task) => task.status === "active");
  const doneTasks = today.tasks.filter((task) => task.status === "done");
  const stats = getDayStats(today);
  const recentDays = useMemo(() => getRecentDays(days, todayKey, 7), [days, todayKey]);

  useEffect(() => {
    saveDays(days);
  }, [days]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  function updateToday(updater) {
    setDays((currentDays) => {
      const currentDay = getDay(currentDays, todayKey);
      const nextDay = updater(currentDay);
      return putDay(currentDays, nextDay);
    });
  }

  function handleAdd(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) {
      setStatus("先写一句今天要做什么。");
      inputRef.current?.focus({ preventScroll: true });
      return;
    }

    updateToday((day) => addTask(day, title).day);
    setDraft("");
    setStatus("已加入今天。");
  }

  function handleComplete(taskId) {
    updateToday((day) => completeTask(day, taskId).day);
    setStatus("已记录完成。");
  }

  function handleReopen(taskId) {
    updateToday((day) => reopenTask(day, taskId).day);
    setStatus("已移回待做。");
  }

  function handleRemove(taskId) {
    updateToday((day) => removeTask(day, taskId).day);
    setStatus("已删除。");
  }

  function handleClearDone() {
    if (doneTasks.length === 0) {
      setStatus("今天还没有完成记录。");
      return;
    }

    if (!window.confirm(`清空今天 ${doneTasks.length} 条完成记录？`)) {
      setStatus("已保留完成记录。");
      return;
    }

    updateToday((day) => ({
      ...day,
      tasks: day.tasks.filter((task) => task.status !== "done")
    }));
    setStatus("已清理已完成记录。");
  }

  function handleExport() {
    const backup = createBackup(days);
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `today-study-backup-${todayKey}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus("已导出 JSON 备份。");
  }

  function handleImportClick() {
    importRef.current?.click();
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    const text = await file.text();
    const result = importBackupText(text);
    if (!result.ok) {
      setStatus("导入失败：请选择从本应用导出的 JSON。");
      return;
    }

    setDays(result.days);
    setStatus("已恢复 JSON 备份。");
  }

  return (
    <main className="app-shell">
      <section className="top-panel" aria-labelledby="app-title">
        <div className="top-panel__main">
          <div className="top-panel__copy">
            <p className="eyebrow">{formatDate(todayKey)}</p>
            <h1 id="app-title">今天做什么</h1>
            <p className="subtitle">先写下一件最小的学习动作。做完点一下，今天就能看见自己推进了什么。</p>
          </div>

          <form className="composer__form" onSubmit={handleAdd}>
            <label className="composer__label" htmlFor="task-input">现在先做</label>
            <div className="composer__row">
              <input
                id="task-input"
                ref={inputRef}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setStatus(event.target.value.trim() ? "按 Enter 记录。" : "打开就写，不用先想清楚完整计划。");
                }}
                type="text"
                autoComplete="off"
                maxLength="80"
                placeholder="例如：看完高数第 3 节并写 3 个问题"
              />
              <button className="primary-button" type="submit" aria-label="记录今天要做的学习项">
                <PlusIcon />
                记录
              </button>
            </div>
          </form>

          <div className="quick-picks" aria-label="快速填入">
            {quickPicks.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => {
                  setDraft(text);
                  setStatus("按 Enter 记录。");
                  inputRef.current?.focus({ preventScroll: true });
                }}
              >
                {text}
              </button>
            ))}
          </div>
          <p className="live-status" aria-live="polite">{status}</p>
        </div>

        <div className="top-panel__art" aria-hidden="true">
          <div className="album-stack album-stack--one" />
          <div className="album-stack album-stack--two" />
          <div className="album-stack album-stack--three" />
        </div>
      </section>

      <section className="summary-strip" aria-label="今日进度">
        <Stat label="全部" value={stats.total} />
        <Stat label="待做" value={stats.active} />
        <Stat label="完成" value={stats.done} />
        <div className="progress-cell">
          <span>进度</span>
          <strong>{stats.progress}%</strong>
          <div className="progress-bar" aria-hidden="true">
            <i style={{ width: `${stats.progress}%` }} />
          </div>
        </div>
      </section>

      <div className="toolbar-panel" aria-label="备份和恢复">
        <button type="button" className="secondary-button" onClick={handleExport}>导出 JSON</button>
        <button type="button" className="secondary-button" onClick={handleImportClick}>导入 JSON</button>
        <input ref={importRef} hidden type="file" accept="application/json,.json" onChange={handleImport} />
      </div>

      <div className="work-grid">
        <section className="list-panel" aria-labelledby="active-title">
          <div className="section-heading">
            <h2 id="active-title">待做队列</h2>
            <span>像播放列表一样，一个个推进</span>
          </div>
          {activeTasks.length === 0 ? (
            <p className="empty-state">还没有待做。写下一件最小的学习动作。</p>
          ) : (
            <ul className="task-list">
              {activeTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  mode="active"
                  onComplete={handleComplete}
                  onRemove={handleRemove}
                />
              ))}
            </ul>
          )}
        </section>

        <section className="list-panel list-panel--done" aria-labelledby="done-title">
          <div className="section-heading">
            <h2 id="done-title">今天做了什么</h2>
            <button className="text-button" type="button" onClick={handleClearDone} disabled={doneTasks.length === 0}>
              清空完成
            </button>
          </div>
          {doneTasks.length === 0 ? (
            <p className="empty-state">完成后会自动沉到这里。</p>
          ) : (
            <ul className="task-list">
              {doneTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  mode="done"
                  onReopen={handleReopen}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="history-panel" aria-labelledby="history-title">
        <div className="section-heading">
          <h2 id="history-title">最近 7 天</h2>
          <span>只显示本机保存过的记录</span>
        </div>
        <ul className="history-list">
          {recentDays.map((day) => (
            <li key={day.dateKey}>
              <span>{formatShortDate(day.dateKey)}</span>
              <strong>{day.stats.done}</strong>
              <em>{day.stats.total === 0 ? "无记录" : `${day.stats.progress}%`}</em>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TaskRow({ task, mode, onComplete, onRemove, onReopen }) {
  const isDone = mode === "done";
  return (
    <li className={`task ${isDone ? "task--done" : "task--active"}`}>
      {isDone ? (
        <div className="task__done-mark" aria-hidden="true"><CheckIcon /></div>
      ) : (
        <button className="task__check" type="button" onClick={() => onComplete(task.id)} aria-label={`标记完成：${task.title}`}>
          <CheckIcon />
        </button>
      )}
      <div className="task__body">
        <p>{task.title}</p>
        <span>{formatTime(isDone ? task.completedAt : task.createdAt)} {isDone ? "完成" : "加入"}</span>
      </div>
      {isDone ? (
        <button className="icon-button" type="button" onClick={() => onReopen(task.id)} aria-label={`移回待做：${task.title}`}>
          <RotateIcon />
        </button>
      ) : (
        <button className="icon-button" type="button" onClick={() => onRemove(task.id)} aria-label={`删除：${task.title}`}>
          <TrashIcon />
        </button>
      )}
    </li>
  );
}

function formatDate(dateKey) {
  const [year, month, date] = dateKey.split("-");
  return `${year}年${Number(month)}月${Number(date)}日`;
}

function formatShortDate(dateKey) {
  const [, month, date] = dateKey.split("-");
  return `${Number(month)}月${Number(date)}日`;
}

function formatTime(isoTime) {
  if (!isoTime) {
    return "--:--";
  }

  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function RotateIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v6h6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="m19 6-1 14H6L5 6" />
    </svg>
  );
}
