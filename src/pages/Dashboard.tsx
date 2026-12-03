import { memo, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTasks } from "../store/tasks";
import { currentSessionMs, useFocus } from "../store/focus";
import { fmtHMS } from "../lib/time";
import { AnimatedNumber } from "../components/ui/AnimatedNumber";
import { supabase } from "../lib/supabase";
import { useSessionStore } from "../auth/session";
import { cn } from "../lib/cn";

interface DailyBucket {
  date: string;        // yyyy-mm-dd
  label: string;       // "Mon"
  focusMs: number;
  tasksDone: number;
}

const DAY_MS = 24 * 3600_000;
const SHORT_DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const useSevenDayHistory = (): { data: DailyBucket[]; loading: boolean } => {
  const user = useSessionStore((s) => s.user);
  const tasks = useTasks((s) => s.tasks);
  const [focusByDay, setFocusByDay] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setFocusByDay({}); setLoading(false); return; }
    let cancelled = false;
    (async () => {
      setLoading(true);
      const since = new Date(Date.now() - 6 * DAY_MS).toISOString();
      const { data } = await supabase
        .from("focus_sessions")
        .select("started_at,duration_ms")
        .gte("started_at", since);
      if (cancelled) return;
      const map: Record<string, number> = {};
      (data ?? []).forEach((r: { started_at: string; duration_ms: number }) => {
        const key = r.started_at.slice(0, 10);
        map[key] = (map[key] ?? 0) + r.duration_ms;
      });
      setFocusByDay(map);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user]);

  const buckets = useMemo<DailyBucket[]>(() => {
    const out: DailyBucket[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * DAY_MS);
      const key = d.toISOString().slice(0, 10);
      const isToday = i === 0;
      out.push({
        date: key,
        label: SHORT_DAY[d.getDay()],
        focusMs: focusByDay[key] ?? 0,
        // Only today's "done" tasks count locally; historical we approximate from focus.
        tasksDone: isToday ? tasks.filter((t) => t.status === "done").length : 0,
      });
    }
    return out;
  }, [focusByDay, tasks]);

  return { data: buckets, loading };
};

const StatBlock = memo(function StatBlock({ label, value, format, hint }: {
  label: string;
  value: number;
  format?: (n: number) => string;
  hint?: string;
}) {
  return (
    <div className="border border-outline-variant p-5 flex flex-col gap-1 bg-surface-container-lowest">
      <span className="font-sans text-xs text-on-surface-variant uppercase tracking-wide">{label}</span>
      <div className="font-serif text-4xl text-on-surface tabular-nums">
        <AnimatedNumber value={value} format={format} duration={600} />
      </div>
      {hint && <span className="font-sans text-xs text-on-surface-variant">{hint}</span>}
    </div>
  );
});

export default function Dashboard() {
  const tasks = useTasks((s) => s.tasks);
  const focus = useFocus();
  const { data: history, loading: historyLoading } = useSevenDayHistory();
  const [, forceTick] = useState(0);
  useEffect(() => {
    if (!focus.isRunning) return;
    const id = setInterval(() => forceTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [focus.isRunning]);

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.status === "done").length;
    const total = tasks.length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    const tagsUsed = new Set(tasks.flatMap((t) => t.tags ?? []));
    return { done, total, pct, uniqueTags: tagsUsed.size };
  }, [tasks]);

  const focusTodayMs = focus.totalFocusedMsToday + (currentSessionMs(focus) - focus.accumulatedMs);
  const focusTodaySec = Math.floor(focusTodayMs / 1000);
  const streakDays = useMemo(() => {
    let streak = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].focusMs > 0 || (i === history.length - 1 && focusTodayMs > 0)) streak++;
      else break;
    }
    return streak;
  }, [history, focusTodayMs]);

  const maxFocusMs = Math.max(1, ...history.map((d) => d.focusMs), focusTodayMs);

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-10">
      <header className="mb-10">
        <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant mb-2">
          Analysis
        </div>
        <h1 className="font-serif text-4xl md:text-5xl text-on-surface">Dashboard</h1>
        <p className="font-sans text-on-surface-variant mt-2 max-w-2xl">
          How today is shaping up and how your last week has gone. All figures update live as you work.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
        <StatBlock label="Completion" value={stats.pct} format={(n) => `${Math.round(n)}%`} hint={`${stats.done} of ${stats.total}`} />
        <StatBlock label="Focused today" value={focusTodaySec} format={(n) => fmtHMS(Math.round(n))} hint={focus.isRunning ? "Live" : "Idle"} />
        <StatBlock label="Streak" value={streakDays} format={(n) => `${Math.round(n)}d`} hint="Days with focus" />
        <StatBlock label="Tags used" value={stats.uniqueTags} hint="Distinct categories" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border border-outline-variant bg-surface-container-lowest p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-serif text-2xl text-on-surface">Last seven days</h2>
              <p className="font-sans text-xs text-on-surface-variant mt-0.5">Time in focus, per day.</p>
            </div>
            <span className="font-mono text-xs text-on-surface-variant uppercase tracking-widest">
              Max · {fmtHMS(Math.floor(maxFocusMs / 1000))}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 h-56 items-end">
            {history.map((d, i) => {
              const h = (d.focusMs / maxFocusMs) * 100;
              const isToday = i === history.length - 1;
              return (
                <div key={d.date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    {d.focusMs > 0 ? fmtHMS(Math.floor(d.focusMs / 1000)).slice(0, 5) : "–"}
                  </span>
                  <div
                    className={cn(
                      "w-full border border-on-surface transition-[height] duration-700 ease-out",
                      isToday ? "bg-primary-container" : "bg-surface-container-high",
                    )}
                    style={{ height: `${Math.max(2, h)}%` }}
                  />
                  <span className={cn("font-sans text-xs", isToday ? "text-on-surface font-semibold" : "text-on-surface-variant")}>
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
          {historyLoading && (
            <div className="font-sans text-xs text-on-surface-variant mt-3 animate-pulse-soft">Loading history…</div>
          )}
        </div>

        <div className="border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-5">
          <div>
            <h2 className="font-serif text-2xl text-on-surface">Where your time went</h2>
            <p className="font-sans text-xs text-on-surface-variant mt-0.5">Tasks grouped by tag.</p>
          </div>
          <TagBreakdown />
          <Link
            to="/today"
            className="mt-auto px-3 py-2 border border-on-surface font-sans text-sm font-semibold text-center hover:bg-on-surface hover:text-surface transition-colors"
          >
            Open today
          </Link>
        </div>
      </section>
    </div>
  );
}

function TagBreakdown() {
  const tasks = useTasks((s) => s.tasks);
  const byTag = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach((t) => {
      const tag = t.tags?.[0] ?? "untagged";
      map.set(tag, (map.get(tag) ?? 0) + (t.estimatedMinutes ?? 30));
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [tasks]);

  const total = byTag.reduce((a, [, m]) => a + m, 0);
  if (byTag.length === 0) return <div className="font-sans text-xs text-on-surface-variant">No data yet.</div>;

  return (
    <ul className="flex flex-col gap-3">
      {byTag.map(([tag, min]) => {
        const pct = Math.round((min / total) * 100);
        return (
          <li key={tag}>
            <div className="flex items-center justify-between font-sans text-sm mb-1">
              <span className="text-on-surface">{tag}</span>
              <span className="font-mono text-xs text-on-surface-variant tabular-nums">{pct}%</span>
            </div>
            <div className="h-1 bg-surface-container-highest">
              <div
                className="h-full bg-on-surface transition-[width] duration-700 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
