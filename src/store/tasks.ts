import { create } from "zustand";
import type { Task, TaskStatus } from "../types";
import { supabase } from "../lib/supabase";
import { rowToTask, taskToRow } from "../lib/mappers";
import { useSessionStore } from "../auth/session";

interface TasksState {
  tasks: Task[];
  loading: boolean;
  initialized: boolean;
  error: string | null;
  fetch: () => Promise<void>;
  setStatus: (id: string, status: TaskStatus) => Promise<void>;
  toggleDone: (id: string) => Promise<void>;
  addTask: (t: Omit<Task, "id" | "createdAt">) => Promise<void>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  bulkInsert: (rows: Omit<Task, "id" | "createdAt">[]) => Promise<Task[]>;
  clear: () => void;
}

export const useTasks = create<TasksState>()((set, get) => ({
  tasks: [],
  loading: false,
  initialized: false,
  error: null,

  fetch: async () => {
    const user = useSessionStore.getState().user;
    if (!user) return;
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      set({ error: error.message, loading: false, initialized: true });
      return;
    }
    set({ tasks: (data ?? []).map(rowToTask), loading: false, initialized: true });
  },

  setStatus: async (id, status) => {
    const prev = get().tasks;
    set({
      tasks: prev.map((t) =>
        t.id === id
          ? { ...t, status, completedAt: status === "done" ? Date.now() : undefined }
          : t,
      ),
    });
    const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
    if (error) set({ tasks: prev, error: error.message });
  },

  toggleDone: async (id) => {
    const t = get().tasks.find((x) => x.id === id);
    if (!t) return;
    const next: TaskStatus = t.status === "done" ? "pending" : "done";
    await get().setStatus(id, next);
  },

  addTask: async (input) => {
    const user = useSessionStore.getState().user;
    if (!user) return;
    const row = { ...taskToRow(input as Partial<Task>), user_id: user.id, vector: input.vector, title: input.title };
    const { data, error } = await supabase.from("tasks").insert(row).select("*").single();
    if (error || !data) {
      set({ error: error?.message ?? "Insert failed" });
      return;
    }
    set((s) => ({ tasks: [...s.tasks, rowToTask(data)] }));
  },

  updateTask: async (id, patch) => {
    const prev = get().tasks;
    set({ tasks: prev.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
    const { error } = await supabase.from("tasks").update(taskToRow(patch)).eq("id", id);
    if (error) set({ tasks: prev, error: error.message });
  },

  removeTask: async (id) => {
    const prev = get().tasks;
    set({ tasks: prev.filter((t) => t.id !== id) });
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) set({ tasks: prev, error: error.message });
  },

  bulkInsert: async (rows) => {
    const user = useSessionStore.getState().user;
    if (!user) return [];
    const payload = rows.map((r) => ({
      ...taskToRow(r as Partial<Task>),
      user_id: user.id,
      vector: r.vector,
      title: r.title,
    }));
    const { data, error } = await supabase.from("tasks").insert(payload).select("*");
    if (error || !data) {
      set({ error: error?.message ?? "Bulk insert failed" });
      return [];
    }
    const inserted = data.map(rowToTask);
    set((s) => ({ tasks: [...s.tasks, ...inserted] }));
    return inserted;
  },

  clear: () => set({ tasks: [], initialized: false, error: null }),
}));
