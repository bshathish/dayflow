import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "../lib/supabase";
import { useSessionStore } from "../auth/session";

interface FocusState {
  isRunning: boolean;
  startedAt: number | null;
  accumulatedMs: number;
  taskId: string | null;
  totalFocusedMsToday: number;
  lastSessionDate: string | null;
  sessionStartedAt: number | null;

  start: (taskId?: string | null) => void;
  pause: () => void;
  stop: () => Promise<void>;
  tickResync: () => void;
}

const todayKey = () => new Date().toISOString().slice(0, 10);

export const useFocus = create<FocusState>()(
  persist(
    (set, get) => ({
      isRunning: false,
      startedAt: null,
      accumulatedMs: 0,
      taskId: null,
      totalFocusedMsToday: 0,
      lastSessionDate: todayKey(),
      sessionStartedAt: null,

      start: (taskId = null) => {
        const now = Date.now();
        set((s) => {
          const today = todayKey();
          const totalForToday = s.lastSessionDate === today ? s.totalFocusedMsToday : 0;
          return {
            isRunning: true,
            startedAt: now,
            taskId,
            lastSessionDate: today,
            totalFocusedMsToday: totalForToday,
            sessionStartedAt: s.sessionStartedAt ?? now,
          };
        });
      },

      pause: () => {
        const s = get();
        if (!s.isRunning || s.startedAt === null) return;
        const delta = Date.now() - s.startedAt;
        set({
          isRunning: false,
          startedAt: null,
          accumulatedMs: s.accumulatedMs + delta,
          totalFocusedMsToday: s.totalFocusedMsToday + delta,
        });
      },

      stop: async () => {
        const s = get();
        const delta = s.isRunning && s.startedAt !== null ? Date.now() - s.startedAt : 0;
        const totalSessionMs = s.accumulatedMs + delta;
        set({
          isRunning: false,
          startedAt: null,
          accumulatedMs: 0,
          taskId: null,
          totalFocusedMsToday: s.totalFocusedMsToday + delta,
          sessionStartedAt: null,
        });

        // Persist to focus_sessions if meaningful (> 10s)
        if (totalSessionMs > 10_000) {
          const user = useSessionStore.getState().user;
          if (!user) return;
          const startedAt = s.sessionStartedAt ?? Date.now() - totalSessionMs;
          await supabase.from("focus_sessions").insert({
            user_id: user.id,
            task_id: s.taskId,
            started_at: new Date(startedAt).toISOString(),
            ended_at: new Date().toISOString(),
            duration_ms: totalSessionMs,
          });
        }
      },

      tickResync: () => {
        const s = get();
        const today = todayKey();
        if (s.lastSessionDate !== today) {
          set({ totalFocusedMsToday: 0, lastSessionDate: today });
        }
      },
    }),
    { name: "dayflow.focus.v2" },
  ),
);

export const currentSessionMs = (s: FocusState): number =>
  s.accumulatedMs + (s.isRunning && s.startedAt !== null ? Date.now() - s.startedAt : 0);
