import { memo, useEffect, useMemo, useState } from "react";
import { useTasks } from "../store/tasks";
import { currentSessionMs, useFocus } from "../store/focus";
import { fmtHMS, pad2, fmtDateLong } from "../lib/time";
import { Checkbox } from "../components/ui/Checkbox";
import { cn } from "../lib/cn";
import type { TaskPriority } from "../types";

const PRIORITY_DOT: Record<TaskPriority, string> = {
  critical: "bg-error",
  high: "bg-primary",
  normal: "bg-outline",
  low: "bg-outline-variant",
};

const TaskRow = memo(function TaskRow({ id }: { id: string }) {
  const t = useTasks((s) => s.tasks.find((x) => x.id === id));
  const toggleDone = useTasks((s) => s.toggleDone);
  const setStatus = useTasks((s) => s.setStatus);
  const removeTask = useTasks((s) => s.removeTask);
  if (!t) return null;
  const isActive = t.status === "in_progress";
  return (
    <li
      className={cn(
        "animate-row-in group px-4 py-3 flex items-start gap-3 border-b border-outline-variant last:border-b-0 transition-colors",
        isActive && "bg-primary-container/30",
      )}
    >
      <Checkbox checked={t.status === "done"} onChange={() => void toggleDone(t.id)} />
      <button
        type="button"
        onClick={() => t.status !== "done" && void setStatus(t.id, isActive ? "pending" : "in_progress")}
        className="flex-1 min-w-0 text-left"
      >
        <div className="flex items-center gap-2 mb-0.5">
          <span className={cn("w-1.5 h-1.5 rounded-full", PRIORITY_DOT[t.priority])} />
          <span
            className={cn(
              "font-sans text-[15px] text-on-surface transition-opacity",
              t.status === "done" && "line-through text-on-surface-variant",
            )}
          >
            {t.title}
          </span>
        </div>
        {(t.startTime || t.estimatedMinutes) && (
          <div className="font-mono text-xs text-on-surface-variant flex items-center gap-2 pl-3.5">
            {t.startTime && <span>{t.startTime}{t.endTime ? `–${t.endTime}` : ""}</span>}
            {t.estimatedMinutes && <span>· {t.estimatedMinutes} min</span>}
            {t.tags?.[0] && <span>· {t.tags[0]}</span>}
          </div>
        )}
      </button>
      {isActive && (
        <span className="font-mono text-[10px] text-tertiary uppercase tracking-widest self-center animate-pulse-soft">
          Live
        </span>
      )}
      <button
        type="button"
        aria-label="Delete task"
        onClick={() => {
          if (confirm(`Delete "${t.title}"?`)) void removeTask(t.id);
        }}
        className="opacity-0 group-hover:opacity-100 font-sans text-xs text-on-surface-variant hover:text-error transition-opacity self-center"
      >
        Delete
      </button>
    </li>
  );
});

function NewTaskForm() {
  const tasks = useTasks((s) => s.tasks);
  const addTask = useTasks((s) => s.addTask);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [startTime, setStartTime] = useState("");
  const [estMin, setEstMin] = useState("");
  const [tag, setTag] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    const nextVector = `T-${(tasks.length + 1).toString().padStart(2, "0")}`;
    await addTask({
      vector: nextVector,
      title: title.trim(),
      status: "pending",
      priority,
      startTime: startTime || undefined,
      endTime: undefined,
      estimatedMinutes: estMin ? Number(estMin) : undefined,
      tags: tag.trim() ? [tag.trim()] : [],
    });
    setTitle(""); setStartTime(""); setEstMin(""); setTag(""); setPriority("normal");
    setBusy(false);
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full px-4 py-3 border border-dashed border-outline-variant text-on-surface-variant text-left font-sans text-sm hover:border-on-surface hover:text-on-surface transition-colors"
      >
        + Add a task
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="animate-fade-up border border-on-surface bg-surface-container-lowest p-3 flex flex-col gap-2">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What are you going to do?"
        className="border border-outline-variant bg-surface px-3 py-2 font-sans text-[15px] focus:outline-none focus:border-on-surface transition-colors"
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className="border border-outline-variant bg-surface px-2 py-1.5 font-sans text-sm focus:outline-none focus:border-on-surface"
        >
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
        <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="border border-outline-variant bg-surface px-2 py-1.5 font-mono text-sm focus:outline-none focus:border-on-surface" />
        <input type="number" min={5} step={5} value={estMin} onChange={(e) => setEstMin(e.target.value)} placeholder="Minutes" className="border border-outline-variant bg-surface px-2 py-1.5 font-sans text-sm focus:outline-none focus:border-on-surface" />
        <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Tag (optional)" className="border border-outline-variant bg-surface px-2 py-1.5 font-sans text-sm focus:outline-none focus:border-on-surface" />
      </div>
      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 font-sans text-sm text-on-surface-variant hover:text-on-surface">Cancel</button>
        <button type="submit" disabled={busy || !title.trim()} className="px-4 py-1.5 bg-on-surface text-surface font-sans text-sm font-semibold disabled:opacity-50 transition-opacity">
          {busy ? "Adding…" : "Add task"}
        </button>
      </div>
    </form>
  );
}

function FocusPanel() {
  const tasks = useTasks((s) => s.tasks);
  const focus = useFocus();
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!focus.isRunning) return;
    const id = setInterval(() => forceTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [focus.isRunning]);

  const activeTask = useMemo(
    () => tasks.find((t) => t.status === "in_progress") ?? tasks.find((t) => t.status === "pending"),
    [tasks],
  );

  const sessionSec = Math.floor(currentSessionMs(focus) / 1000);
  const estMin = activeTask?.estimatedMinutes ?? 30;
  const etaSec = estMin * 60;
  const remaining = Math.max(0, etaSec - sessionSec);
  const progress = Math.min(100, (sessionSec / etaSec) * 100);

  const completeActive = async () => {
    if (!activeTask || activeTask.status === "done") return;
    await useTasks.getState().setStatus(activeTask.id, "done");
    await focus.stop();
  };

  return (
    <aside className="border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-4 h-fit">
      <div className="flex items-center justify-between">
        <h3 className="font-sans font-semibold text-sm text-on-surface uppercase tracking-wide">Focus</h3>
        <span className={cn(
          "font-mono text-[10px] uppercase tracking-widest px-1.5 py-0.5",
          focus.isRunning ? "bg-tertiary-container text-on-tertiary-container animate-pulse-soft" : "text-on-surface-variant border border-outline-variant",
        )}>
          {focus.isRunning ? "Live" : "Idle"}
        </span>
      </div>

      <div className="text-center my-2">
        <div className="font-mono text-6xl md:text-7xl text-on-surface tabular-nums tracking-tight">
          {pad2(Math.floor(sessionSec / 60))}:{pad2(sessionSec % 60)}
        </div>
        <div className="font-sans text-xs text-on-surface-variant mt-2">
          Est {estMin} min · {fmtHMS(remaining)} left
        </div>
      </div>

      <div className="h-1 bg-surface-container-highest overflow-hidden">
        <div className="h-full bg-on-surface transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
      </div>

      <div className="flex items-center gap-2">
        {!focus.isRunning ? (
          <button
            type="button"
            onClick={() => focus.start(activeTask?.id)}
            className="flex-1 px-3 py-2 bg-on-surface text-surface font-sans font-semibold text-sm hover:bg-primary-container hover:text-on-primary-container transition-colors"
          >
            Start
          </button>
        ) : (
          <button
            type="button"
            onClick={() => focus.pause()}
            className="flex-1 px-3 py-2 bg-on-surface text-surface font-sans font-semibold text-sm hover:bg-primary-container hover:text-on-primary-container transition-colors"
          >
            Pause
          </button>
        )}
        <button
          type="button"
          onClick={() => void focus.stop()}
          className="px-3 py-2 border border-outline-variant text-on-surface font-sans font-semibold text-sm hover:border-on-surface transition-colors"
        >
          Stop
        </button>
      </div>

      {activeTask && activeTask.status !== "done" && (
        <button
          type="button"
          onClick={() => void completeActive()}
          className="w-full px-3 py-2 border border-on-surface font-sans font-semibold text-sm hover:bg-on-surface hover:text-surface transition-colors"
        >
          ✓ Complete "{activeTask.title.length > 22 ? activeTask.title.slice(0, 22) + "…" : activeTask.title}"
        </button>
      )}

      <div className="text-xs text-on-surface-variant border-t border-outline-variant pt-3">
        Focused today: <span className="font-mono text-on-surface">{fmtHMS(Math.floor((focus.totalFocusedMsToday + currentSessionMs(focus) - focus.accumulatedMs) / 1000))}</span>
      </div>
    </aside>
  );
}

export default function Today() {
  const tasks = useTasks((s) => s.tasks);
  const initialized = useTasks((s) => s.initialized);
  const today = new Date();

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      // Incomplete first, then by startTime
      const aDone = a.status === "done" ? 1 : 0;
      const bDone = b.status === "done" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const as = a.startTime ?? "99:99";
      const bs = b.startTime ?? "99:99";
      return as.localeCompare(bs);
    });
  }, [tasks]);

  const done = tasks.filter((t) => t.status === "done").length;

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-10">
      <header className="mb-8">
        <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant mb-2">
          {fmtDateLong(today)}
        </div>
        <h1 className="font-serif text-4xl md:text-5xl text-on-surface">
          Today
        </h1>
        <p className="font-sans text-on-surface-variant mt-2">
          {tasks.length === 0 ? "No tasks yet. Add your first below." : `${done} of ${tasks.length} done.`}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <section className="flex flex-col gap-3">
          {initialized && tasks.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-sans text-on-surface-variant mb-6">Nothing scheduled for today.</p>
              <NewTaskForm />
            </div>
          ) : (
            <>
              <ul className="border border-outline-variant bg-surface-container-lowest">
                {sortedTasks.map((t) => <TaskRow key={t.id} id={t.id} />)}
              </ul>
              <NewTaskForm />
            </>
          )}
        </section>

        <FocusPanel />
      </div>
    </div>
  );
}
