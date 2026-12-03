export type TaskStatus = "pending" | "in_progress" | "done" | "deferred";

export type TaskPriority = "critical" | "high" | "normal" | "low";

export interface Task {
  id: string;
  vector: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId?: string;
  goalId?: string;
  startTime?: string;
  endTime?: string;
  estimatedMinutes?: number;
  tags?: string[];
  createdAt: number;
  completedAt?: number;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  summary: string;
  progress: number;
  status: "active" | "paused" | "shipped" | "archived";
  dueDate?: string;
  owner?: string;
  tags?: string[];
  thumbnail?: string;
}

export interface Goal {
  id: string;
  name: string;
  cadence: "daily" | "weekly" | "monthly" | "quarterly";
  streak: number;
  target: number;
  current: number;
  lastCheckin?: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  prompt: string;
  response: string;
  mood?: 1 | 2 | 3 | 4 | 5;
  createdAt: number;
}

export interface DependencyNode {
  id: string;
  label: string;
  tier: number;
  status: "blocked" | "active" | "ready" | "shipped";
  dependsOn: string[];
}
