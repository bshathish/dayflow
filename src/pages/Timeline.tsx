import { memo, useEffect, useMemo, useState } from "react";
import { useTasks } from "../store/tasks";
import { cn } from "../lib/cn";
import { fmtDateLong, pad2 } from "../lib/time";
import type { Task } from "../types";

const DAY_START = 6;
const DAY_END = 23;
const SLOTS = DAY_END - DAY_START;
const HOUR_PX = 56;

const toMin = (hhmm: string | undefined): number | null => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const taskRect = (t: Task) => {
  const start = toMin(t.startTime);
  const end = toMin(t.endTime);
  if (start === null) return null;
  const effectiveEnd = end ?? start + (t.estimatedMinutes ?? 30);
  const windowStart = DAY_START * 60;
  const windowEnd = DAY_END * 60;
  const top = ((Math.max(windowStart, start) - windowStart) / (windowEnd - windowStart)) * 100;
  const height = ((Math.min(windowEnd, effectiveEnd) - Math.max(windowStart, start)) / (windowEnd - windowStart)) * 100;
  return { top, height: Math.max(2, height) };
};

export default function Timeline() {
  const tasks = useTasks((s) => s.tasks);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const nowTop = useMemo(() => {
    const m = now.getHours() * 60 + now.getMinutes();
    const ws = DAY_START * 60;
    const we = DAY_END * 60;
    if (m < ws || m > we) return null;
    return ((m - ws) / (we - ws)) * 100;
  }, [now]);

  const positioned = tasks.filter((t) => t.startTime);

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-10">
      <header className="mb-8">
        <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant mb-2">
          {fmtDateLong(now)}
        </div>
        <h1 className="font-serif text-4xl md:text-5xl text-on-surface">Timeline</h1>
        <p className="font-sans text-on-surface-variant mt-2 max-w-2xl">
          How the day is laid out, hour by hour. The red line is now.
        </p>
      </header>

      <div className="grid grid-cols-[72px_1fr] border border-outline-variant bg-surface-container-lowest">
        <div className="relative border-r border-outline-variant" style={{ height: `${SLOTS * HOUR_PX}px` }}>
          {Array.from({ length: SLOTS + 1 }).map((_, i) => (
            <div
              key={i}
              className="absolute left-0 right-0 px-3 font-mono text-xs text-on-surface-variant"
              style={{ top: `${(i / SLOTS) * 100}%`, transform: "translateY(-50%)" }}
            >
              {pad2(DAY_START + i)}:00
            </div>
          ))}
        </div>

        <div className="relative" style={{ height: `${SLOTS * HOUR_PX}px` }}>
          {Array.from({ length: SLOTS }).map((_, i) => (
            <div
              key={i}
              className="absolute left-0 right-0 border-t border-outline-variant/40"
              style={{ top: `${((i + 1) / SLOTS) * 100}%` }}
            />
          ))}
          {positioned.map((t) => {
            const r = taskRect(t);
            if (!r) return null;
            return (
              <div
                key={t.id}
                className={cn(
                  "animate-fade-up absolute left-3 right-3 border border-on-surface p-2 overflow-hidden transition-colors",
                  t.status === "done" && "bg-surface-container-high opacity-70",
                  t.status === "in_progress" && "bg-tertiary-container",
                  t.status === "pending" && "bg-surface",
                )}
                style={{ top: `${r.top}%`, height: `calc(${r.height}% - 4px)` }}
              >
                <div className="font-mono text-xs text-on-surface-variant">
                  {t.startTime}{t.endTime ? `–${t.endTime}` : ""}
                </div>
                <div className={cn("font-sans text-sm text-on-surface truncate", t.status === "done" && "line-through")}>
                  {t.title}
                </div>
                {t.status === "in_progress" && (
                  <div className="mt-1 inline-block font-mono text-[10px] uppercase tracking-widest bg-tertiary text-on-tertiary px-1.5 py-0.5">
                    Live
                  </div>
                )}
              </div>
            );
          })}
          {nowTop !== null && (
            <div
              className="absolute left-0 right-0 flex items-center gap-2 z-10 pointer-events-none"
              style={{ top: `${nowTop}%` }}
            >
              <span className="w-2 h-2 bg-error -ml-1 rounded-full" />
              <div className="flex-1 h-px bg-error" />
              <span className="font-mono text-xs text-error font-semibold tabular-nums bg-surface px-1">
                {pad2(now.getHours())}:{pad2(now.getMinutes())}
              </span>
            </div>
          )}
        </div>
      </div>

      {positioned.length === 0 && (
        <p className="font-sans text-sm text-on-surface-variant mt-4 text-center">
          No scheduled tasks today — add a task with a start time from the Today page.
        </p>
      )}
    </div>
  );
}

export const _TimelineMemo = memo(Timeline);
