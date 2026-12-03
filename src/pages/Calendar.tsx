import { memo, useEffect, useMemo, useState } from "react";
import { useTasks } from "../store/tasks";
import { supabase } from "../lib/supabase";
import { useSessionStore } from "../auth/session";
import { cn } from "../lib/cn";
import { pad2 } from "../lib/time";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const getMonthMatrix = (year: number, month: number): Date[][] => {
  const first = new Date(year, month, 1);
  const startDow = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - startDow);
  const rows: Date[][] = [];
  for (let r = 0; r < 6; r++) {
    const row: Date[] = [];
    for (let c = 0; c < 7; c++) {
      row.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + r * 7 + c));
    }
    rows.push(row);
  }
  return rows;
};

const keyOf = (d: Date) => d.toISOString().slice(0, 10);

interface DayBucket { completed: number; focusMin: number }

const useMonthBuckets = (year: number, month: number): Record<string, DayBucket> => {
  const user = useSessionStore((s) => s.user);
  const tasksToday = useTasks((s) => s.tasks);
  const [map, setMap] = useState<Record<string, DayBucket>>({});

  useEffect(() => {
    if (!user) { setMap({}); return; }
    let cancelled = false;
    (async () => {
      const first = new Date(year, month, 1).toISOString();
      const last = new Date(year, month + 1, 0, 23, 59, 59).toISOString();
      const [focus, done] = await Promise.all([
        supabase.from("focus_sessions").select("started_at,duration_ms").gte("started_at", first).lte("started_at", last),
        supabase.from("tasks").select("completed_at").not("completed_at", "is", null).gte("completed_at", first).lte("completed_at", last),
      ]);
      if (cancelled) return;
      const out: Record<string, DayBucket> = {};
      (focus.data ?? []).forEach((r: { started_at: string; duration_ms: number }) => {
        const k = r.started_at.slice(0, 10);
        if (!out[k]) out[k] = { completed: 0, focusMin: 0 };
        out[k].focusMin += Math.round(r.duration_ms / 60_000);
      });
      (done.data ?? []).forEach((r: { completed_at: string | null }) => {
        if (!r.completed_at) return;
        const k = r.completed_at.slice(0, 10);
        if (!out[k]) out[k] = { completed: 0, focusMin: 0 };
        out[k].completed += 1;
      });
      // Add today's locally-tracked completions (DB may not have completed_at set yet for recent).
      const today = keyOf(new Date());
      const localDone = tasksToday.filter((t) => t.status === "done").length;
      if (localDone > 0) {
        if (!out[today]) out[today] = { completed: 0, focusMin: 0 };
        out[today].completed = Math.max(out[today].completed, localDone);
      }
      setMap(out);
    })();
    return () => { cancelled = true; };
  }, [user, year, month, tasksToday]);

  return map;
};

export default function Calendar() {
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<Date | null>(() => new Date());
  const matrix = useMemo(() => getMonthMatrix(cursor.getFullYear(), cursor.getMonth()), [cursor]);
  const today = new Date();
  const buckets = useMonthBuckets(cursor.getFullYear(), cursor.getMonth());

  const shift = (delta: number) => {
    const next = new Date(cursor);
    next.setMonth(next.getMonth() + delta);
    setCursor(next);
  };

  const selectedKey = selected ? keyOf(selected) : null;
  const selectedBucket = selectedKey ? buckets[selectedKey] : undefined;

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-10">
      <header className="mb-8 flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant mb-2">
            Month view
          </div>
          <h1 className="font-serif text-4xl md:text-5xl text-on-surface">
            {MONTHS[cursor.getMonth()]} <span className="italic">{cursor.getFullYear()}</span>
          </h1>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => shift(-1)} className="w-9 h-9 border border-outline-variant hover:border-on-surface font-mono transition-colors">‹</button>
          <button onClick={() => { setCursor(new Date()); setSelected(new Date()); }} className="px-3 h-9 border border-outline-variant hover:border-on-surface font-sans text-sm transition-colors">Today</button>
          <button onClick={() => shift(1)} className="w-9 h-9 border border-outline-variant hover:border-on-surface font-mono transition-colors">›</button>
        </div>
      </header>

      <div className="border border-outline-variant bg-surface-container-lowest">
        <div className="grid grid-cols-7 border-b border-outline-variant">
          {WEEKDAYS.map((d) => (
            <div key={d} className="p-2.5 font-sans text-xs uppercase tracking-wide text-on-surface-variant text-center border-r border-outline-variant last:border-r-0">
              {d}
            </div>
          ))}
        </div>
        {matrix.map((row, ri) => (
          <div key={ri} className="grid grid-cols-7 border-b border-outline-variant last:border-b-0">
            {row.map((d) => {
              const isOther = d.getMonth() !== cursor.getMonth();
              const isToday = d.toDateString() === today.toDateString();
              const isSelected = selected && d.toDateString() === selected.toDateString();
              const b = buckets[keyOf(d)];
              return (
                <button
                  key={d.toISOString()}
                  onClick={() => setSelected(d)}
                  className={cn(
                    "min-h-[88px] p-2 border-r border-outline-variant last:border-r-0 flex flex-col gap-1 text-left transition-colors",
                    isOther && "bg-surface-container-low text-on-surface-variant",
                    isToday && "bg-primary-container/30",
                    isSelected && "ring-2 ring-on-surface ring-inset",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={cn("font-sans text-sm tabular-nums", isToday && "font-semibold")}>
                      {pad2(d.getDate())}
                    </span>
                    {b && b.completed > 0 && (
                      <span className="font-mono text-xs bg-on-surface text-surface px-1 tabular-nums">
                        {b.completed}
                      </span>
                    )}
                  </div>
                  {b && b.focusMin > 0 && (
                    <div className="mt-auto">
                      <div className="h-1 bg-surface-container-highest">
                        <div
                          className="h-full bg-tertiary transition-[width] duration-700 ease-out"
                          style={{ width: `${Math.min(100, (b.focusMin / 240) * 100)}%` }}
                        />
                      </div>
                      <div className="font-mono text-[10px] text-on-surface-variant mt-0.5 tabular-nums">
                        {Math.floor(b.focusMin / 60)}h {b.focusMin % 60}m
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {selected && (
        <section className="animate-fade-up mt-6 border border-outline-variant bg-surface-container-lowest p-5">
          <div className="font-sans text-sm text-on-surface-variant mb-1">
            {selected.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <div className="flex items-center gap-8 flex-wrap">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant">Completed</div>
              <div className="font-serif text-3xl tabular-nums">{selectedBucket?.completed ?? 0}</div>
            </div>
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant">Focus</div>
              <div className="font-serif text-3xl tabular-nums">
                {selectedBucket ? `${Math.floor(selectedBucket.focusMin / 60)}h ${selectedBucket.focusMin % 60}m` : "0h 0m"}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export const _CalendarMemo = memo(Calendar);
