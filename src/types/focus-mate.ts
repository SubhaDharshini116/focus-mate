export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus = "To-Do" | "In Progress" | "Completed";

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD or empty string
  priority: TaskPriority;
  status: TaskStatus;
  isTop3: boolean;
  inDailyPlanner: boolean;
  plannerTime?: string;
  estimatedMinutes: number;
  goalId?: string;
  createdAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export type GoalColor = "purple" | "teal" | "green";

export interface Goal {
  id: string;
  title: string;
  description: string;
  targetDate: string; // YYYY-MM-DD or empty string
  color: GoalColor;
  milestones: GoalMilestone[];
}

export interface WeeklyFocusDay {
  date: string; // YYYY-MM-DD
  day: string;
  minutes: number;
  tasksCompleted: number;
  isToday?: boolean;
}

export type DistractionCategory = "phone" | "chat" | "tabs" | "other";

export interface DistractionItem {
  id: string;
  label: string;
  category: DistractionCategory;
  count: number;
}

export interface DistractionRecord {
  id: string;
  focusSessionId: string | null;
  category: DistractionCategory;
  reason: string;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  taskTitle: string;
  durationMinutes: number;
  sessionType: "focus" | "starter_sprint";
  status: "in_progress" | "paused" | "completed" | "cancelled";
  startedAt: string;
  completedAt: string | null;
  isStarterSprint: boolean;
}

export interface FocusMateState {
  profile: Profile | null;
  tasks: Task[];
  goals: Goal[];
  weeklyHistory: WeeklyFocusDay[];
  distractions: DistractionItem[];
  distractionLogs: DistractionRecord[];
  sessions: FocusSession[];
  activeFocusTaskId: string;
  todayFocusMinutes: number;
  todayCompletedSessions: number;
  streakDays: number;
  personalBestStreak: number;
}
