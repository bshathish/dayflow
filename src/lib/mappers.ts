import type { Goal, JournalEntry, Project, Task, DependencyNode } from "../types";
import type {
  GoalRow,
  JournalRow,
  ProjectRow,
  TaskRow,
  DependencyNodeRow,
} from "./database.types";

// --- Tasks -------------------------------------------------------------------
export const rowToTask = (r: TaskRow): Task => ({
  id: r.id,
  vector: r.vector,
  title: r.title,
  description: r.description ?? undefined,
  status: r.status,
  priority: r.priority,
  projectId: r.project_id ?? undefined,
  goalId: r.goal_id ?? undefined,
  startTime: r.start_time ?? undefined,
  endTime: r.end_time ?? undefined,
  estimatedMinutes: r.estimated_minutes ?? undefined,
  tags: r.tags,
  createdAt: new Date(r.created_at).getTime(),
  completedAt: r.completed_at ? new Date(r.completed_at).getTime() : undefined,
});

export const taskToRow = (t: Partial<Task>): Partial<TaskRow> => ({
  ...(t.vector !== undefined && { vector: t.vector }),
  ...(t.title !== undefined && { title: t.title }),
  ...(t.description !== undefined && { description: t.description ?? null }),
  ...(t.status !== undefined && { status: t.status }),
  ...(t.priority !== undefined && { priority: t.priority }),
  ...(t.projectId !== undefined && { project_id: t.projectId ?? null }),
  ...(t.goalId !== undefined && { goal_id: t.goalId ?? null }),
  ...(t.startTime !== undefined && { start_time: t.startTime ?? null }),
  ...(t.endTime !== undefined && { end_time: t.endTime ?? null }),
  ...(t.estimatedMinutes !== undefined && { estimated_minutes: t.estimatedMinutes ?? null }),
  ...(t.tags !== undefined && { tags: t.tags ?? [] }),
});

// --- Projects ----------------------------------------------------------------
export const rowToProject = (r: ProjectRow): Project => ({
  id: r.id,
  code: r.code,
  name: r.name,
  summary: r.summary ?? "",
  progress: r.progress,
  status: r.status,
  dueDate: r.due_date ?? undefined,
  owner: r.owner ?? undefined,
  tags: r.tags,
  thumbnail: r.thumbnail ?? undefined,
});

export const projectToRow = (p: Partial<Project>): Partial<ProjectRow> => ({
  ...(p.code !== undefined && { code: p.code }),
  ...(p.name !== undefined && { name: p.name }),
  ...(p.summary !== undefined && { summary: p.summary }),
  ...(p.progress !== undefined && { progress: p.progress }),
  ...(p.status !== undefined && { status: p.status }),
  ...(p.dueDate !== undefined && { due_date: p.dueDate ?? null }),
  ...(p.owner !== undefined && { owner: p.owner ?? null }),
  ...(p.tags !== undefined && { tags: p.tags ?? [] }),
  ...(p.thumbnail !== undefined && { thumbnail: p.thumbnail ?? null }),
});

// --- Goals -------------------------------------------------------------------
export const rowToGoal = (r: GoalRow): Goal => ({
  id: r.id,
  name: r.name,
  cadence: r.cadence,
  streak: r.streak,
  target: r.target,
  current: r.current_count,
  lastCheckin: r.last_checkin ? new Date(r.last_checkin).getTime() : undefined,
});

export const goalToRow = (g: Partial<Goal>): Partial<GoalRow> => ({
  ...(g.name !== undefined && { name: g.name }),
  ...(g.cadence !== undefined && { cadence: g.cadence }),
  ...(g.streak !== undefined && { streak: g.streak }),
  ...(g.target !== undefined && { target: g.target }),
  ...(g.current !== undefined && { current_count: g.current }),
});

// --- Journal -----------------------------------------------------------------
export const rowToJournal = (r: JournalRow): JournalEntry => ({
  id: r.id,
  date: r.entry_date,
  prompt: r.prompt,
  response: r.response,
  mood: (r.mood ?? undefined) as JournalEntry["mood"],
  createdAt: new Date(r.created_at).getTime(),
});

export const journalToRow = (e: Partial<JournalEntry>): Partial<JournalRow> => ({
  ...(e.prompt !== undefined && { prompt: e.prompt }),
  ...(e.response !== undefined && { response: e.response }),
  ...(e.mood !== undefined && { mood: e.mood ?? null }),
  ...(e.date !== undefined && { entry_date: e.date.slice(0, 10) }),
});

// --- Dependency nodes --------------------------------------------------------
export const rowToDepNode = (r: DependencyNodeRow): DependencyNode => ({
  id: r.id,
  label: r.label,
  tier: r.tier,
  status: r.status,
  dependsOn: r.depends_on,
});
