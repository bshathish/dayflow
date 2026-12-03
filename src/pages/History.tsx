import { memo, useMemo, useState } from "react";
import { useTasks } from "../store/tasks";
import { cn } from "../lib/cn";

export default function History() {
  const tasks = useTasks((s) => s.tasks);
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("all");

  const done = useMemo(() => tasks.filter((t) => t.status === "done"), [tasks]);

  const tags = useMemo(() => {
    const s = new Set<string>();
    done.forEach((t) => (t.tags ?? []).forEach((tag) => s.add(tag)));
    return ["all", ...Array.from(s).sort()];
  }, [done]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return done.filter((t) => {
      if (tagFilter !== "all" && !(t.tags ?? []).includes(tagFilter)) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.vector.toLowerCase().includes(q);
    });
  }, [done, query, tagFilter]);

  const totalMin = filtered.reduce((a, t) => a + (t.estimatedMinutes ?? 0), 0);

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-10">
      <header className="mb-8">
        <div className="font-mono text-xs uppercase tracking-widest text-on-surface-variant mb-2">
          Archive
        </div>
        <h1 className="font-serif text-4xl md:text-5xl text-on-surface">History</h1>
        <p className="font-sans text-on-surface-variant mt-2">
          Everything you've finished. Search by title or filter by tag.
        </p>
      </header>

      <div className="flex items-center gap-2 flex-wrap mb-5">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks…"
          className="flex-1 min-w-[200px] border border-outline-variant bg-surface-container-lowest px-3 py-2 font-sans text-sm focus:outline-none focus:border-on-surface transition-colors"
        />
        <select
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="border border-outline-variant bg-surface-container-lowest px-3 py-2 font-sans text-sm focus:outline-none focus:border-on-surface"
        >
          {tags.map((t) => (
            <option key={t} value={t}>{t === "all" ? "All tags" : t}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => { setQuery(""); setTagFilter("all"); }}
          className="px-3 py-2 border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-on-surface font-sans text-sm transition-colors"
        >
          Clear
        </button>
      </div>

      <div className="flex items-center justify-between mb-3 font-sans text-xs text-on-surface-variant">
        <span>{filtered.length} task{filtered.length === 1 ? "" : "s"}</span>
        {totalMin > 0 && (
          <span className="font-mono tabular-nums">
            ≈ {Math.floor(totalMin / 60)}h {totalMin % 60}m
          </span>
        )}
      </div>

      <div className="border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant">
        {filtered.length === 0 ? (
          <div className="p-10 text-center font-sans text-sm text-on-surface-variant">
            {done.length === 0
              ? "No completed tasks yet. Check one off on the Today page."
              : "No matches for this filter."}
          </div>
        ) : (
          filtered.map((t, i) => (
            <div
              key={t.id}
              className={cn(
                "animate-fade-up px-4 py-3 flex items-center gap-3",
                i % 2 === 1 && "bg-surface-container-low/60",
              )}
              style={{ animationDelay: `${Math.min(i, 10) * 20}ms` }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-on-surface shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-sans text-sm text-on-surface truncate">{t.title}</div>
                <div className="font-mono text-xs text-on-surface-variant flex items-center gap-2">
                  <span>{t.vector}</span>
                  {t.startTime && <span>· {t.startTime}</span>}
                  {t.tags?.[0] && <span>· {t.tags[0]}</span>}
                </div>
              </div>
              {t.estimatedMinutes && (
                <span className="font-mono text-xs text-on-surface-variant tabular-nums shrink-0">
                  {t.estimatedMinutes}m
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export const _HistoryMemo = memo(History);
