"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  DistractionCategory,
  DistractionItem,
  DistractionRecord,
  FocusMateState,
  FocusSession,
  Goal,
  GoalColor,
  Profile,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types/focus-mate";
import {
  buildWeeklyHistory,
  computeStreaks,
  DailyStatRow,
  formatFullToday,
  formatShortToday,
  formatWeekRangeHeader,
  getLocalDateKey,
  parseToIsoDate,
} from "@/lib/focus-helpers";

const LEGACY_STORAGE_KEY = "focus_mate_data_v1";

interface ToastMessage {
  id: string;
  text: string;
  tone: "success" | "info" | "warning" | "error";
}

interface TimerState {
  activeSessionId: string | null;
  durationMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  isStarterSprint: boolean;
  statusText: string;
  justCompletedSession: FocusSession | null;
}

const EMPTY_STATE: FocusMateState = {
  profile: null,
  tasks: [],
  goals: [],
  weeklyHistory: [],
  distractions: [
    {
      id: "cat-phone",
      label: "Social & Phone Notifications",
      category: "phone",
      count: 0,
    },
    {
      id: "cat-chat",
      label: "Unscheduled Chat Messages",
      category: "chat",
      count: 0,
    },
    {
      id: "cat-tabs",
      label: "Context Switching / Tabs",
      category: "tabs",
      count: 0,
    },
  ],
  distractionLogs: [],
  sessions: [],
  activeFocusTaskId: "",
  todayFocusMinutes: 0,
  todayCompletedSessions: 0,
  streakDays: 0,
  personalBestStreak: 0,
};

interface FocusMateContextValue {
  authUser: User | null;
  authLoading: boolean;
  signOut: () => Promise<void>;

  todayLabels: {
    shortToday: string;
    fullToday: string;
    weekRangeLabel: string;
  };

  state: FocusMateState;
  dataLoading: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;

  // Safe LocalStorage migration
  hasPendingLocalMigration: boolean;
  migratingLocalData: boolean;
  importLocalStorageToSupabase: () => Promise<void>;
  dismissLocalMigration: () => void;

  toast: ToastMessage | null;
  dismissToast: () => void;
  showToast: (
    text: string,
    tone?: "success" | "info" | "warning" | "error"
  ) => void;

  // Task operations
  addTask: (input: {
    title: string;
    description: string;
    dueDate: string;
    priority: TaskPriority;
    status?: TaskStatus;
    isTop3?: boolean;
    inDailyPlanner?: boolean;
    plannerTime?: string;
    estimatedMinutes?: number;
    goalId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskCompleted: (id: string) => Promise<void>;
  cycleTaskStatus: (id: string) => Promise<void>;
  toggleDailyPlannerSlot: (
    id: string,
    plannerTime?: string
  ) => Promise<{
    ok: boolean;
    reason?: string;
  }>;
  toggleTop3: (id: string) => Promise<{ ok: boolean; reason?: string }>;

  // Goal operations
  addGoal: (input: {
    title: string;
    description: string;
    targetDate: string;
    color: GoalColor;
    milestoneTitles?: string[];
  }) => Promise<void>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => Promise<void>;
  getGoalProgress: (goal: Goal) => {
    percent: number;
    completedCount: number;
    totalCount: number;
  };

  // Focus Room & Timer operations
  timer: TimerState;
  setActiveFocusTask: (taskId: string) => void;
  setTimerDuration: (minutes: number, starter?: boolean) => Promise<void>;
  startTimer: () => Promise<void>;
  pauseTimer: () => Promise<void>;
  resetTimer: () => Promise<void>;
  completeSessionEarly: () => Promise<void>;
  clearCompletedSessionModal: () => void;

  // Distractions
  logDistraction: (
    category: DistractionCategory,
    customLabel?: string
  ) => Promise<void>;
  resetDistractions: () => Promise<void>;
}

const FocusMateContext = createContext<FocusMateContextValue | null>(null);

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + i * 0.14 + 0.45
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.46);
    });
  } catch {
    // Ignore audio context restriction errors
  }
}

const DISTRACTION_META: Record<DistractionCategory, string> = {
  phone: "Social & Phone Notifications",
  chat: "Unscheduled Chat Messages",
  tabs: "Context Switching / Tabs",
  other: "Other Interruptions",
};

function summarizeDistractions(logs: DistractionRecord[]): DistractionItem[] {
  const counts: Record<DistractionCategory, number> = {
    phone: 0,
    chat: 0,
    tabs: 0,
    other: 0,
  };
  for (const log of logs) {
    counts[log.category] = (counts[log.category] ?? 0) + 1;
  }

  const base: DistractionItem[] = [
    {
      id: "cat-phone",
      label: DISTRACTION_META.phone,
      category: "phone",
      count: counts.phone,
    },
    {
      id: "cat-chat",
      label: DISTRACTION_META.chat,
      category: "chat",
      count: counts.chat,
    },
    {
      id: "cat-tabs",
      label: DISTRACTION_META.tabs,
      category: "tabs",
      count: counts.tabs,
    },
  ];
  if (counts.other > 0) {
    base.push({
      id: "cat-other",
      label: DISTRACTION_META.other,
      category: "other",
      count: counts.other,
    });
  }
  return base;
}

export function FocusMateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [state, setState] = useState<FocusMateState>(EMPTY_STATE);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [hasPendingLocalMigration, setHasPendingLocalMigration] =
    useState(false);
  const [migratingLocalData, setMigratingLocalData] = useState(false);
  const [todayLabels, setTodayLabels] = useState({
    shortToday: "Today",
    fullToday: "Today",
    weekRangeLabel: "Last 7 Days",
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      const now = new Date();
      setTodayLabels({
        shortToday: formatShortToday(now),
        fullToday: formatFullToday(now),
        weekRangeLabel: formatWeekRangeHeader(now),
      });
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const [timer, setTimer] = useState<TimerState>({
    activeSessionId: null,
    durationMinutes: 25,
    remainingSeconds: 25 * 60,
    isRunning: false,
    isStarterSprint: false,
    statusText: "Ready to focus",
    justCompletedSession: null,
  });

  const showToast = useCallback(
    (
      text: string,
      tone: "success" | "info" | "warning" | "error" = "success"
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToast({ id, text, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const dismissToast = useCallback(() => setToast(null), []);

  // Load all user records from Supabase PostgreSQL
  const loadUserWorkspace = useCallback(
    async (user: User) => {
      setDataLoading(true);
      setDataError(null);
      const todayKey = getLocalDateKey();

      try {
        const [
          profileRes,
          goalsRes,
          milestonesRes,
          tasksRes,
          plansRes,
          sessionsRes,
          distractionsRes,
          dailyStatsRes,
        ] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, email, avatar_url")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("goals")
            .select("id, title, description, target_date, color, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("goal_milestones")
            .select("id, goal_id, title, is_completed, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("tasks")
            .select(
              "id, title, description, priority, status, due_date, goal_id, is_top_focus, estimated_minutes, created_at"
            )
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("daily_plans")
            .select("id, plan_date, task_id, is_top_three, time_slot")
            .eq("user_id", user.id)
            .eq("plan_date", todayKey),
          supabase
            .from("focus_sessions")
            .select(
              "id, task_id, task_title, duration_minutes, session_type, started_at, completed_at, status, created_at"
            )
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(200),
          supabase
            .from("distractions")
            .select("id, focus_session_id, category, reason, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(200),
          supabase
            .from("daily_stats")
            .select("stat_date, focus_minutes, completed_tasks")
            .eq("user_id", user.id)
            .order("stat_date", { ascending: false })
            .limit(90),
        ]);

        const firstErr =
          profileRes.error ||
          goalsRes.error ||
          milestonesRes.error ||
          tasksRes.error ||
          plansRes.error ||
          sessionsRes.error ||
          distractionsRes.error ||
          dailyStatsRes.error;

        if (firstErr) {
          throw new Error(firstErr.message);
        }

        // Ensure profile exists if user confirmed before trigger or profile was missing
        let profile: Profile;
        if (profileRes.data) {
          profile = {
            id: profileRes.data.id,
            fullName:
              profileRes.data.full_name ||
              (user.user_metadata?.full_name as string) ||
              user.email?.split("@")[0] ||
              "Focus Mate User",
            email: profileRes.data.email || user.email || "",
            avatarUrl: profileRes.data.avatar_url ?? null,
          };
        } else {
          const fallbackName =
            (user.user_metadata?.full_name as string) ||
            user.email?.split("@")[0] ||
            "Focus Mate User";
          await supabase.from("profiles").upsert({
            id: user.id,
            full_name: fallbackName,
            email: user.email ?? "",
          });
          profile = {
            id: user.id,
            fullName: fallbackName,
            email: user.email ?? "",
            avatarUrl: null,
          };
        }

        // Group milestones by goal_id
        const milestonesByGoal = new Map<
          string,
          { id: string; title: string; done: boolean }[]
        >();
        for (const m of milestonesRes.data ?? []) {
          const list = milestonesByGoal.get(m.goal_id) ?? [];
          list.push({
            id: m.id,
            title: m.title,
            done: Boolean(m.is_completed),
          });
          milestonesByGoal.set(m.goal_id, list);
        }

        const goals: Goal[] = (goalsRes.data ?? []).map((g) => ({
          id: g.id,
          title: g.title,
          description: g.description ?? "",
          targetDate: g.target_date ?? "",
          color: (g.color as GoalColor) || "purple",
          milestones: milestonesByGoal.get(g.id) ?? [],
        }));

        const plansByTask = new Map<
          string,
          { is_top_three: boolean; time_slot: string | null }
        >();
        for (const p of plansRes.data ?? []) {
          plansByTask.set(p.task_id, {
            is_top_three: Boolean(p.is_top_three),
            time_slot: p.time_slot,
          });
        }

        const tasks: Task[] = (tasksRes.data ?? []).map((t) => {
          const plan = plansByTask.get(t.id);
          return {
            id: t.id,
            title: t.title,
            description: t.description ?? "",
            dueDate: t.due_date ?? "",
            priority: (t.priority as TaskPriority) || "Medium",
            status: (t.status as TaskStatus) || "To-Do",
            isTop3: Boolean(t.is_top_focus || plan?.is_top_three),
            inDailyPlanner: Boolean(plan),
            plannerTime: plan?.time_slot ?? undefined,
            estimatedMinutes: t.estimated_minutes ?? 30,
            goalId: t.goal_id ?? undefined,
            createdAt: t.created_at,
          };
        });

        const sessions: FocusSession[] = (sessionsRes.data ?? []).map((s) => ({
          id: s.id,
          taskId: s.task_id ?? null,
          taskTitle: s.task_title || "Deep Focus Session",
          durationMinutes: s.duration_minutes,
          sessionType:
            s.session_type === "starter_sprint" ? "starter_sprint" : "focus",
          status: s.status as FocusSession["status"],
          startedAt: s.started_at,
          completedAt: s.completed_at,
          isStarterSprint: s.session_type === "starter_sprint",
        }));

        const distractionLogs: DistractionRecord[] = (
          distractionsRes.data ?? []
        ).map((d) => ({
          id: d.id,
          focusSessionId: d.focus_session_id ?? null,
          category: (d.category as DistractionCategory) || "other",
          reason: d.reason,
          createdAt: d.created_at,
        }));

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        const weeklyLogs = distractionLogs.filter(
          (l) => new Date(l.createdAt).getTime() >= sevenDaysAgo.getTime()
        );

        const dailyStatsRows: DailyStatRow[] = dailyStatsRes.data ?? [];
        const weeklyHistory = buildWeeklyHistory(
          dailyStatsRows,
          sessions,
          todayKey
        );

        const todaySessions = sessions.filter((s) => {
          if (s.status !== "completed") return false;
          const dt = new Date(s.completedAt || s.startedAt);
          return (
            !Number.isNaN(dt.getTime()) && getLocalDateKey(dt) === todayKey
          );
        });
        const todaySessionMinutes = todaySessions.reduce(
          (sum, s) => sum + s.durationMinutes,
          0
        );
        const todayStatRow = dailyStatsRows.find(
          (d) => d.stat_date === todayKey
        );
        const todayFocusMinutes = Math.max(
          todayStatRow?.focus_minutes ?? 0,
          todaySessionMinutes
        );

        const { currentStreak, personalBest } = computeStreaks(
          dailyStatsRows,
          sessions,
          tasks,
          todayKey
        );

        const defaultActiveTaskId =
          tasks.find((t) => t.status !== "Completed")?.id ?? tasks[0]?.id ?? "";

        setState((prev) => ({
          profile,
          tasks,
          goals,
          weeklyHistory,
          distractions: summarizeDistractions(weeklyLogs),
          distractionLogs,
          sessions,
          activeFocusTaskId:
            prev.activeFocusTaskId &&
            tasks.some((t) => t.id === prev.activeFocusTaskId)
              ? prev.activeFocusTaskId
              : defaultActiveTaskId,
          todayFocusMinutes,
          todayCompletedSessions: todaySessions.length,
          streakDays: currentStreak,
          personalBestStreak: personalBest,
        }));

        // Check if safe LocalStorage migration is available (only if user DB is empty & not yet handled)
        try {
          const migrationMarker = window.localStorage.getItem(
            `focus_mate_migrated_v1_${user.id}`
          );
          const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
          if (
            !migrationMarker &&
            legacyRaw &&
            tasks.length === 0 &&
            goals.length === 0 &&
            sessions.length === 0
          ) {
            const parsed = JSON.parse(legacyRaw) as {
              tasks?: unknown[];
              goals?: unknown[];
            };
            if (
              (Array.isArray(parsed.tasks) && parsed.tasks.length > 0) ||
              (Array.isArray(parsed.goals) && parsed.goals.length > 0)
            ) {
              setHasPendingLocalMigration(true);
            }
          } else {
            setHasPendingLocalMigration(false);
          }
        } catch {
          setHasPendingLocalMigration(false);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load your workspace from Supabase.";
        setDataError(msg);
      } finally {
        setDataLoading(false);
      }
    },
    [supabase]
  );

  // Sync Supabase Auth session & listen for auth state changes
  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        const user = data.user ?? null;
        setAuthUser(user);
        setAuthLoading(false);
        if (user) {
          void loadUserWorkspace(user);
        } else {
          setState(EMPTY_STATE);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "INITIAL_SESSION") return;
      const user = session?.user ?? null;
      setAuthUser(user);
      setAuthLoading(false);
      if (user && (event === "SIGNED_IN" || event === "USER_UPDATED")) {
        void loadUserWorkspace(user);
      } else if (event === "SIGNED_OUT") {
        setState(EMPTY_STATE);
        setHasPendingLocalMigration(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadUserWorkspace]);

  const refreshData = useCallback(async () => {
    if (!authUser) return;
    await loadUserWorkspace(authUser);
  }, [authUser, loadUserWorkspace]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
    setState(EMPTY_STATE);
  }, [supabase]);

  // Helper to update today's daily_stats delta safely
  const bumpTodayDailyStats = useCallback(
    async (deltaMinutes: number, deltaCompletedTasks: number) => {
      if (!authUser) return;
      const todayKey = getLocalDateKey();
      const { data: existing } = await supabase
        .from("daily_stats")
        .select("id, focus_minutes, completed_tasks")
        .eq("user_id", authUser.id)
        .eq("stat_date", todayKey)
        .maybeSingle();

      const nextMinutes = Math.max(
        0,
        (existing?.focus_minutes ?? 0) + deltaMinutes
      );
      const nextCompleted = Math.max(
        0,
        (existing?.completed_tasks ?? 0) + deltaCompletedTasks
      );

      await supabase.from("daily_stats").upsert(
        {
          user_id: authUser.id,
          stat_date: todayKey,
          focus_minutes: nextMinutes,
          completed_tasks: nextCompleted,
        },
        { onConflict: "user_id,stat_date" }
      );
    },
    [authUser, supabase]
  );

  // Safe migration of legacy LocalStorage data into Supabase
  const importLocalStorageToSupabase = useCallback(async () => {
    if (!authUser) return;
    setMigratingLocalData(true);
    try {
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!legacyRaw) {
        setHasPendingLocalMigration(false);
        return;
      }
      const parsed = JSON.parse(legacyRaw) as {
        goals?: Array<{
          id: string;
          title: string;
          description?: string;
          targetDate?: string;
          color?: GoalColor;
          milestones?: Array<{ title: string; done?: boolean }>;
        }>;
        tasks?: Array<{
          id: string;
          title: string;
          description?: string;
          dueDate?: string;
          priority?: TaskPriority;
          status?: TaskStatus;
          isTop3?: boolean;
          inDailyPlanner?: boolean;
          plannerTime?: string;
          estimatedMinutes?: number;
          goalId?: string;
        }>;
      };

      const goalIdMap = new Map<string, string>();
      for (const g of parsed.goals ?? []) {
        const { data: insertedGoal, error: goalErr } = await supabase
          .from("goals")
          .insert({
            user_id: authUser.id,
            title: g.title,
            description: g.description ?? "",
            target_date: parseToIsoDate(g.targetDate),
            color: g.color ?? "purple",
          })
          .select("id")
          .single();
        if (goalErr) throw new Error(goalErr.message);
        goalIdMap.set(g.id, insertedGoal.id);

        if (g.milestones && g.milestones.length > 0) {
          await supabase.from("goal_milestones").insert(
            g.milestones.map((m) => ({
              goal_id: insertedGoal.id,
              user_id: authUser.id,
              title: m.title,
              is_completed: Boolean(m.done),
            }))
          );
        }
      }

      const todayKey = getLocalDateKey();
      let plannedAdded = 0;
      let top3Added = 0;

      for (const t of parsed.tasks ?? []) {
        const pinTop = Boolean(t.isTop3) && top3Added < 3;
        if (pinTop) top3Added++;

        const { data: insertedTask, error: taskErr } = await supabase
          .from("tasks")
          .insert({
            user_id: authUser.id,
            title: t.title,
            description: t.description ?? "",
            priority: t.priority ?? "Medium",
            status: t.status ?? "To-Do",
            due_date: parseToIsoDate(t.dueDate),
            goal_id: t.goalId ? goalIdMap.get(t.goalId) ?? null : null,
            is_top_focus: pinTop,
            estimated_minutes: t.estimatedMinutes ?? 30,
          })
          .select("id")
          .single();
        if (taskErr) throw new Error(taskErr.message);

        if (t.inDailyPlanner && plannedAdded < 5) {
          plannedAdded++;
          await supabase.from("daily_plans").insert({
            user_id: authUser.id,
            plan_date: todayKey,
            task_id: insertedTask.id,
            is_top_three: pinTop,
            time_slot: t.plannerTime ?? "4:00 PM",
          });
        }
      }

      window.localStorage.setItem(
        `focus_mate_migrated_v1_${authUser.id}`,
        "imported"
      );
      setHasPendingLocalMigration(false);
      await loadUserWorkspace(authUser);
      showToast("Local tasks and goals imported into your account!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to import local data.",
        "error"
      );
    } finally {
      setMigratingLocalData(false);
    }
  }, [authUser, loadUserWorkspace, showToast, supabase]);

  const dismissLocalMigration = useCallback(() => {
    if (authUser) {
      window.localStorage.setItem(
        `focus_mate_migrated_v1_${authUser.id}`,
        "skipped"
      );
    }
    setHasPendingLocalMigration(false);
  }, [authUser]);

  // Complete a Focus Room session and persist to focus_sessions + daily_stats
  const recordCompletedSession = useCallback(
    async (
      minutesCompleted: number,
      isStarter: boolean,
      existingSessionId: string | null
    ) => {
      if (!authUser) return;
      const safeMinutes = Math.max(1, minutesCompleted);
      const activeTask = state.tasks.find(
        (t) => t.id === state.activeFocusTaskId
      );
      const nowIso = new Date().toISOString();

      try {
        let savedRow:
          | {
              id: string;
              task_id: string | null;
              task_title: string;
              duration_minutes: number;
              session_type: string;
              started_at: string;
              completed_at: string | null;
              status: string;
            }
          | null = null;

        if (existingSessionId) {
          const { data, error } = await supabase
            .from("focus_sessions")
            .update({
              duration_minutes: safeMinutes,
              completed_at: nowIso,
              status: "completed",
            })
            .eq("id", existingSessionId)
            .eq("user_id", authUser.id)
            .select()
            .single();
          if (error) throw new Error(error.message);
          savedRow = data;
        } else {
          const { data, error } = await supabase
            .from("focus_sessions")
            .insert({
              user_id: authUser.id,
              task_id: activeTask?.id ?? null,
              task_title: activeTask?.title ?? "Deep Focus Session",
              duration_minutes: safeMinutes,
              session_type: isStarter ? "starter_sprint" : "focus",
              started_at: new Date(
                Date.now() - safeMinutes * 60 * 1000
              ).toISOString(),
              completed_at: nowIso,
              status: "completed",
            })
            .select()
            .single();
          if (error) throw new Error(error.message);
          savedRow = data;
        }

        await bumpTodayDailyStats(safeMinutes, 0);

        const sessionObj: FocusSession = {
          id: savedRow?.id ?? `sess-${Date.now()}`,
          taskId: savedRow?.task_id ?? activeTask?.id ?? null,
          taskTitle:
            savedRow?.task_title ?? activeTask?.title ?? "Deep Focus Session",
          durationMinutes: safeMinutes,
          sessionType: isStarter ? "starter_sprint" : "focus",
          status: "completed",
          startedAt: savedRow?.started_at ?? nowIso,
          completedAt: savedRow?.completed_at ?? nowIso,
          isStarterSprint: isStarter,
        };

        playCompletionChime();
        setTimer((prev) => ({
          ...prev,
          activeSessionId: null,
          isRunning: false,
          remainingSeconds: prev.durationMinutes * 60,
          statusText: "Session complete!",
          justCompletedSession: sessionObj,
        }));
        await loadUserWorkspace(authUser);
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : "Could not save focus session to database.",
          "error"
        );
      }
    },
    [
      authUser,
      bumpTodayDailyStats,
      loadUserWorkspace,
      showToast,
      state.activeFocusTaskId,
      state.tasks,
      supabase,
    ]
  );

  const recordCompletedSessionRef = useRef(recordCompletedSession);
  useEffect(() => {
    recordCompletedSessionRef.current = recordCompletedSession;
  }, [recordCompletedSession]);

  // Global timer tick across all pages
  useEffect(() => {
    if (!timer.isRunning) return;
    const interval = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.remainingSeconds <= 1) {
          window.setTimeout(() => {
            void recordCompletedSessionRef.current(
              prev.durationMinutes,
              prev.isStarterSprint,
              prev.activeSessionId
            );
          }, 0);
          return {
            ...prev,
            remainingSeconds: 0,
            isRunning: false,
            statusText: "Session complete!",
          };
        }
        return {
          ...prev,
          remainingSeconds: prev.remainingSeconds - 1,
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timer.isRunning]);

  // =========================================================================
  // Task CRUD
  // =========================================================================
  const addTask: FocusMateContextValue["addTask"] = useCallback(
    async (input) => {
      if (!authUser) {
        return { ok: false, error: "You must be signed in." };
      }
      if (input.inDailyPlanner) {
        const plannedCount = state.tasks.filter((t) => t.inDailyPlanner).length;
        if (plannedCount >= 5) {
          const msg = "Daily Planner is capped at 5 tasks per day.";
          showToast(msg, "warning");
          return { ok: false, error: msg };
        }
      }
      if (input.isTop3) {
        const top3Count = state.tasks.filter((t) => t.isTop3).length;
        if (top3Count >= 3) {
          const msg = "Top 3 Focus supports a maximum of 3 tasks per day.";
          showToast(msg, "warning");
          return { ok: false, error: msg };
        }
      }

      try {
        const { data, error } = await supabase
          .from("tasks")
          .insert({
            user_id: authUser.id,
            title: input.title.trim(),
            description: input.description.trim(),
            priority: input.priority,
            status: input.status ?? "To-Do",
            due_date: parseToIsoDate(input.dueDate),
            goal_id: input.goalId || null,
            is_top_focus: Boolean(input.isTop3),
            estimated_minutes: input.estimatedMinutes ?? 30,
          })
          .select()
          .single();

        if (error) throw new Error(error.message);

        if (input.inDailyPlanner) {
          const todayKey = getLocalDateKey();
          const { error: planErr } = await supabase.from("daily_plans").insert({
            user_id: authUser.id,
            plan_date: todayKey,
            task_id: data.id,
            is_top_three: Boolean(input.isTop3),
            time_slot: input.plannerTime ?? "4:30 PM",
          });
          if (planErr) throw new Error(planErr.message);
        }

        if ((input.status ?? "To-Do") === "Completed") {
          await bumpTodayDailyStats(0, 1);
        }

        await loadUserWorkspace(authUser);
        showToast(`Added "${input.title.trim()}"`, "success");
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to create task.";
        showToast(msg, "error");
        return { ok: false, error: msg };
      }
    },
    [
      authUser,
      bumpTodayDailyStats,
      loadUserWorkspace,
      showToast,
      state.tasks,
      supabase,
    ]
  );

  const updateTask = useCallback(
    async (id: string, updates: Partial<Task>) => {
      if (!authUser) return;
      const existing = state.tasks.find((t) => t.id === id);
      try {
        const payload: Record<string, unknown> = {};
        if (updates.title !== undefined) payload.title = updates.title.trim();
        if (updates.description !== undefined)
          payload.description = updates.description.trim();
        if (updates.priority !== undefined) payload.priority = updates.priority;
        if (updates.status !== undefined) payload.status = updates.status;
        if (updates.dueDate !== undefined)
          payload.due_date = parseToIsoDate(updates.dueDate);
        if ("goalId" in updates) payload.goal_id = updates.goalId || null;
        if (updates.isTop3 !== undefined) payload.is_top_focus = updates.isTop3;
        if (updates.estimatedMinutes !== undefined)
          payload.estimated_minutes = updates.estimatedMinutes;

        const { error } = await supabase
          .from("tasks")
          .update(payload)
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);

        if (existing && updates.status && existing.status !== updates.status) {
          if (updates.status === "Completed") {
            await bumpTodayDailyStats(0, 1);
          } else if (existing.status === "Completed") {
            await bumpTodayDailyStats(0, -1);
          }
        }

        await loadUserWorkspace(authUser);
        showToast("Task updated", "success");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to update task.",
          "error"
        );
      }
    },
    [
      authUser,
      bumpTodayDailyStats,
      loadUserWorkspace,
      showToast,
      state.tasks,
      supabase,
    ]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      if (!authUser) return;
      try {
        const { error } = await supabase
          .from("tasks")
          .delete()
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
        await loadUserWorkspace(authUser);
        showToast("Task deleted", "info");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to delete task.",
          "error"
        );
      }
    },
    [authUser, loadUserWorkspace, showToast, supabase]
  );

  const toggleTaskCompleted = useCallback(
    async (id: string) => {
      if (!authUser) return;
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;
      const becomingCompleted = target.status !== "Completed";
      const nextStatus: TaskStatus = becomingCompleted ? "Completed" : "To-Do";

      // Optimistic UI update
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, status: nextStatus } : t
        ),
      }));

      try {
        const { error } = await supabase
          .from("tasks")
          .update({ status: nextStatus })
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);

        await bumpTodayDailyStats(0, becomingCompleted ? 1 : -1);
        await loadUserWorkspace(authUser);
      } catch (err) {
        await loadUserWorkspace(authUser);
        showToast(
          err instanceof Error ? err.message : "Failed to update task status.",
          "error"
        );
      }
    },
    [
      authUser,
      bumpTodayDailyStats,
      loadUserWorkspace,
      showToast,
      state.tasks,
      supabase,
    ]
  );

  const cycleTaskStatus = useCallback(
    async (id: string) => {
      if (!authUser) return;
      const order: TaskStatus[] = ["To-Do", "In Progress", "Completed"];
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;
      const nextStatus =
        order[(order.indexOf(target.status) + 1) % order.length];
      const delta =
        target.status !== "Completed" && nextStatus === "Completed"
          ? 1
          : target.status === "Completed" && nextStatus !== "Completed"
            ? -1
            : 0;

      try {
        const { error } = await supabase
          .from("tasks")
          .update({ status: nextStatus })
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);

        if (delta !== 0) {
          await bumpTodayDailyStats(0, delta);
        }
        await loadUserWorkspace(authUser);
        showToast(`Status set to ${nextStatus}`, "info");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to update status.",
          "error"
        );
      }
    },
    [
      authUser,
      bumpTodayDailyStats,
      loadUserWorkspace,
      showToast,
      state.tasks,
      supabase,
    ]
  );

  const toggleDailyPlannerSlot = useCallback(
    async (id: string, plannerTime?: string) => {
      if (!authUser) return { ok: false, reason: "Not signed in." };
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return { ok: false, reason: "Task not found." };

      const todayKey = getLocalDateKey();

      try {
        if (target.inDailyPlanner) {
          const { error } = await supabase
            .from("daily_plans")
            .delete()
            .eq("user_id", authUser.id)
            .eq("plan_date", todayKey)
            .eq("task_id", id);
          if (error) throw new Error(error.message);
          await loadUserWorkspace(authUser);
          showToast("Removed from Daily Planner", "info");
          return { ok: true };
        } else {
          const currentCount = state.tasks.filter(
            (t) => t.inDailyPlanner
          ).length;
          if (currentCount >= 5) {
            const msg =
              "Daily Planner is capped at 5 planned tasks to prevent overwhelm.";
            showToast(msg, "warning");
            return { ok: false, reason: msg };
          }
          const { error } = await supabase.from("daily_plans").insert({
            user_id: authUser.id,
            plan_date: todayKey,
            task_id: id,
            is_top_three: target.isTop3,
            time_slot: plannerTime ?? target.plannerTime ?? "4:00 PM",
          });
          if (error) throw new Error(error.message);
          await loadUserWorkspace(authUser);
          showToast("Added to Daily Planner", "success");
          return { ok: true };
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Could not update Daily Planner.";
        showToast(msg, "error");
        return { ok: false, reason: msg };
      }
    },
    [authUser, loadUserWorkspace, showToast, state.tasks, supabase]
  );

  const toggleTop3 = useCallback(
    async (id: string) => {
      if (!authUser) return { ok: false, reason: "Not signed in." };
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return { ok: false, reason: "Task not found." };

      const nextTop = !target.isTop3;
      if (nextTop) {
        const currentTop3 = state.tasks.filter((t) => t.isTop3).length;
        if (currentTop3 >= 3) {
          const msg = "Today's Top 3 Focus supports up to 3 priority tasks.";
          showToast(msg, "warning");
          return { ok: false, reason: msg };
        }
      }

      try {
        const { error } = await supabase
          .from("tasks")
          .update({ is_top_focus: nextTop })
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);

        if (target.inDailyPlanner) {
          const todayKey = getLocalDateKey();
          await supabase
            .from("daily_plans")
            .update({ is_top_three: nextTop })
            .eq("user_id", authUser.id)
            .eq("plan_date", todayKey)
            .eq("task_id", id);
        }

        await loadUserWorkspace(authUser);
        showToast(
          nextTop ? "Pinned to Top 3 Focus" : "Removed from Top 3 Focus",
          "info"
        );
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to update Top 3 Focus.";
        showToast(msg, "error");
        return { ok: false, reason: msg };
      }
    },
    [authUser, loadUserWorkspace, showToast, state.tasks, supabase]
  );

  // =========================================================================
  // Goal & Milestone CRUD
  // =========================================================================
  const addGoal: FocusMateContextValue["addGoal"] = useCallback(
    async (input) => {
      if (!authUser) return;
      try {
        const { data: insertedGoal, error: goalErr } = await supabase
          .from("goals")
          .insert({
            user_id: authUser.id,
            title: input.title.trim(),
            description: input.description.trim(),
            target_date: parseToIsoDate(input.targetDate),
            color: input.color,
          })
          .select()
          .single();

        if (goalErr) throw new Error(goalErr.message);

        const cleanMilestones = (input.milestoneTitles ?? [])
          .map((m) => m.trim())
          .filter(Boolean);

        if (cleanMilestones.length > 0) {
          const { error: msErr } = await supabase
            .from("goal_milestones")
            .insert(
              cleanMilestones.map((title) => ({
                goal_id: insertedGoal.id,
                user_id: authUser.id,
                title,
                is_completed: false,
              }))
            );
          if (msErr) throw new Error(msErr.message);
        }

        await loadUserWorkspace(authUser);
        showToast(`Goal "${input.title.trim()}" created`, "success");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to create goal.",
          "error"
        );
      }
    },
    [authUser, loadUserWorkspace, showToast, supabase]
  );

  const updateGoal = useCallback(
    async (id: string, updates: Partial<Goal>) => {
      if (!authUser) return;
      try {
        const payload: Record<string, unknown> = {};
        if (updates.title !== undefined) payload.title = updates.title.trim();
        if (updates.description !== undefined)
          payload.description = updates.description.trim();
        if (updates.targetDate !== undefined)
          payload.target_date = parseToIsoDate(updates.targetDate);
        if (updates.color !== undefined) payload.color = updates.color;

        if (Object.keys(payload).length > 0) {
          const { error } = await supabase
            .from("goals")
            .update(payload)
            .eq("id", id)
            .eq("user_id", authUser.id);
          if (error) throw new Error(error.message);
        }

        if (updates.milestones !== undefined) {
          // Replace milestones cleanly so additions/removals/renames stay synced
          await supabase
            .from("goal_milestones")
            .delete()
            .eq("goal_id", id)
            .eq("user_id", authUser.id);

          if (updates.milestones.length > 0) {
            const { error: msErr } = await supabase
              .from("goal_milestones")
              .insert(
                updates.milestones.map((m) => ({
                  goal_id: id,
                  user_id: authUser.id,
                  title: m.title.trim(),
                  is_completed: m.done,
                }))
              );
            if (msErr) throw new Error(msErr.message);
          }
        }

        await loadUserWorkspace(authUser);
        showToast("Goal updated", "success");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to update goal.",
          "error"
        );
      }
    },
    [authUser, loadUserWorkspace, showToast, supabase]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (!authUser) return;
      try {
        // Tasks have ON DELETE SET NULL so unrelated or linked tasks are preserved!
        const { error } = await supabase
          .from("goals")
          .delete()
          .eq("id", id)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
        await loadUserWorkspace(authUser);
        showToast("Goal deleted (linked tasks preserved)", "info");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to delete goal.",
          "error"
        );
      }
    },
    [authUser, loadUserWorkspace, showToast, supabase]
  );

  const toggleGoalMilestone = useCallback(
    async (goalId: string, milestoneId: string) => {
      if (!authUser) return;
      const goal = state.goals.find((g) => g.id === goalId);
      const ms = goal?.milestones.find((m) => m.id === milestoneId);
      if (!ms) return;
      const nextDone = !ms.done;

      // Optimistic update
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                milestones: g.milestones.map((m) =>
                  m.id === milestoneId ? { ...m, done: nextDone } : m
                ),
              }
            : g
        ),
      }));

      try {
        const { error } = await supabase
          .from("goal_milestones")
          .update({ is_completed: nextDone })
          .eq("id", milestoneId)
          .eq("user_id", authUser.id);
        if (error) throw new Error(error.message);
      } catch (err) {
        await loadUserWorkspace(authUser);
        showToast(
          err instanceof Error ? err.message : "Failed to update milestone.",
          "error"
        );
      }
    },
    [authUser, loadUserWorkspace, showToast, state.goals, supabase]
  );

  const getGoalProgress = useCallback(
    (goal: Goal) => {
      const linkedTasks = state.tasks.filter((t) => t.goalId === goal.id);
      const totalCount = linkedTasks.length + goal.milestones.length;
      if (totalCount === 0) {
        return { percent: 0, completedCount: 0, totalCount: 0 };
      }
      const doneTasks = linkedTasks.filter(
        (t) => t.status === "Completed"
      ).length;
      const doneMilestones = goal.milestones.filter((m) => m.done).length;
      const completedCount = doneTasks + doneMilestones;
      const percent = Math.round((completedCount / totalCount) * 100);
      return { percent, completedCount, totalCount };
    },
    [state.tasks]
  );

  // =========================================================================
  // Focus Room Session Controls
  // =========================================================================
  const setActiveFocusTask = useCallback(
    (taskId: string) => {
      setState((prev) => ({ ...prev, activeFocusTaskId: taskId }));
      const task = state.tasks.find((t) => t.id === taskId);
      if (task) showToast(`Focusing on: ${task.title}`, "info");
    },
    [state.tasks, showToast]
  );

  const setTimerDuration = useCallback(
    async (minutes: number, starter = false) => {
      if (timer.activeSessionId && authUser) {
        await supabase
          .from("focus_sessions")
          .update({ status: "cancelled" })
          .eq("id", timer.activeSessionId)
          .eq("user_id", authUser.id);
      }
      setTimer({
        activeSessionId: null,
        durationMinutes: minutes,
        remainingSeconds: minutes * 60,
        isRunning: false,
        isStarterSprint: starter,
        statusText: starter
          ? "5-min starter ready"
          : `${minutes}-minute session ready`,
        justCompletedSession: null,
      });
    },
    [authUser, supabase, timer.activeSessionId]
  );

  const startTimer = useCallback(async () => {
    if (timer.isRunning) return;
    let sessionId = timer.activeSessionId;

    if (!sessionId && authUser) {
      const activeTask = state.tasks.find(
        (t) => t.id === state.activeFocusTaskId
      );
      try {
        const { data, error } = await supabase
          .from("focus_sessions")
          .insert({
            user_id: authUser.id,
            task_id: activeTask?.id ?? null,
            task_title: activeTask?.title ?? "Deep Focus Session",
            duration_minutes: timer.durationMinutes,
            session_type: timer.isStarterSprint ? "starter_sprint" : "focus",
            started_at: new Date().toISOString(),
            status: "in_progress",
          })
          .select("id")
          .single();
        if (!error && data) {
          sessionId = data.id;
        }
      } catch {
        // Keep countdown resilient even if initial insert fails
      }
    } else if (sessionId && authUser) {
      await supabase
        .from("focus_sessions")
        .update({ status: "in_progress" })
        .eq("id", sessionId)
        .eq("user_id", authUser.id);
    }

    setTimer((prev) => ({
      ...prev,
      activeSessionId: sessionId,
      isRunning: true,
      statusText: prev.isStarterSprint
        ? "5-min starter sprint active"
        : "Deep focus active",
      justCompletedSession: null,
    }));
  }, [
    authUser,
    state.activeFocusTaskId,
    state.tasks,
    supabase,
    timer.activeSessionId,
    timer.durationMinutes,
    timer.isRunning,
    timer.isStarterSprint,
  ]);

  const pauseTimer = useCallback(async () => {
    if (timer.activeSessionId && authUser) {
      await supabase
        .from("focus_sessions")
        .update({ status: "paused" })
        .eq("id", timer.activeSessionId)
        .eq("user_id", authUser.id);
    }
    setTimer((prev) => ({
      ...prev,
      isRunning: false,
      statusText: "Paused",
    }));
  }, [authUser, supabase, timer.activeSessionId]);

  const resetTimer = useCallback(async () => {
    if (timer.activeSessionId && authUser) {
      await supabase
        .from("focus_sessions")
        .update({ status: "cancelled" })
        .eq("id", timer.activeSessionId)
        .eq("user_id", authUser.id);
    }
    setTimer((prev) => ({
      ...prev,
      activeSessionId: null,
      isRunning: false,
      remainingSeconds: prev.durationMinutes * 60,
      statusText: "Ready to focus",
      justCompletedSession: null,
    }));
  }, [authUser, supabase, timer.activeSessionId]);

  const completeSessionEarly = useCallback(async () => {
    const elapsedSeconds =
      timer.durationMinutes * 60 - timer.remainingSeconds;
    const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    await recordCompletedSession(
      elapsedMinutes,
      timer.isStarterSprint,
      timer.activeSessionId
    );
  }, [
    recordCompletedSession,
    timer.activeSessionId,
    timer.durationMinutes,
    timer.isStarterSprint,
    timer.remainingSeconds,
  ]);

  const clearCompletedSessionModal = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      justCompletedSession: null,
      statusText: "Ready to focus",
    }));
  }, []);

  // =========================================================================
  // Distractions
  // =========================================================================
  const logDistraction = useCallback(
    async (category: DistractionCategory, customLabel?: string) => {
      if (!authUser) return;
      const reason = customLabel?.trim() || DISTRACTION_META[category];

      try {
        const { error } = await supabase.from("distractions").insert({
          user_id: authUser.id,
          focus_session_id: timer.activeSessionId,
          category,
          reason,
        });
        if (error) throw new Error(error.message);

        await loadUserWorkspace(authUser);
        showToast("Distraction logged — back to deep flow!", "info");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to log distraction.",
          "error"
        );
      }
    },
    [authUser, loadUserWorkspace, showToast, supabase, timer.activeSessionId]
  );

  const resetDistractions = useCallback(async () => {
    if (!authUser) return;
    try {
      const { error } = await supabase
        .from("distractions")
        .delete()
        .eq("user_id", authUser.id);
      if (error) throw new Error(error.message);
      await loadUserWorkspace(authUser);
      showToast("Distraction log cleared", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to clear distractions.",
        "error"
      );
    }
  }, [authUser, loadUserWorkspace, showToast, supabase]);

  const value = useMemo<FocusMateContextValue>(
    () => ({
      authUser,
      authLoading,
      signOut,
      todayLabels,
      state,
      dataLoading,
      dataError,
      refreshData,
      hasPendingLocalMigration,
      migratingLocalData,
      importLocalStorageToSupabase,
      dismissLocalMigration,
      toast,
      dismissToast,
      showToast,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskCompleted,
      cycleTaskStatus,
      toggleDailyPlannerSlot,
      toggleTop3,
      addGoal,
      updateGoal,
      deleteGoal,
      toggleGoalMilestone,
      getGoalProgress,
      timer,
      setActiveFocusTask,
      setTimerDuration,
      startTimer,
      pauseTimer,
      resetTimer,
      completeSessionEarly,
      clearCompletedSessionModal,
      logDistraction,
      resetDistractions,
    }),
    [
      authUser,
      authLoading,
      signOut,
      todayLabels,
      state,
      dataLoading,
      dataError,
      refreshData,
      hasPendingLocalMigration,
      migratingLocalData,
      importLocalStorageToSupabase,
      dismissLocalMigration,
      toast,
      dismissToast,
      showToast,
      addTask,
      updateTask,
      deleteTask,
      toggleTaskCompleted,
      cycleTaskStatus,
      toggleDailyPlannerSlot,
      toggleTop3,
      addGoal,
      updateGoal,
      deleteGoal,
      toggleGoalMilestone,
      getGoalProgress,
      timer,
      setActiveFocusTask,
      setTimerDuration,
      startTimer,
      pauseTimer,
      resetTimer,
      completeSessionEarly,
      clearCompletedSessionModal,
      logDistraction,
      resetDistractions,
    ]
  );

  return (
    <FocusMateContext.Provider value={value}>
      {children}
    </FocusMateContext.Provider>
  );
}

export function useFocusMate() {
  const ctx = useContext(FocusMateContext);
  if (!ctx) {
    throw new Error("useFocusMate must be used within FocusMateProvider");
  }
  return ctx;
}
