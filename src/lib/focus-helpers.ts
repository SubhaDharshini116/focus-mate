import { FocusSession, Task, WeeklyFocusDay } from "@/types/focus-mate";

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateKey(dt);
}

export function formatDisplayDate(isoDate?: string | null): string {
  if (!isoDate) return "No date";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const dt = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export function parseToIsoDate(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return getLocalDateKey(parsed);
}

export function formatShortToday(date: Date = new Date()): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function formatFullToday(date: Date = new Date()): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatWeekRangeHeader(date: Date = new Date()): string {
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - 6
  );
  const startLabel = start.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
  });
  const endLabel = end.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
  return `${startLabel} – ${endLabel}`;
}

export interface DailyStatRow {
  stat_date: string;
  focus_minutes: number;
  completed_tasks: number;
}

export function buildWeeklyHistory(
  dailyStats: DailyStatRow[],
  sessions: FocusSession[],
  todayKey: string
): WeeklyFocusDay[] {
  const statsByDate = new Map<string, DailyStatRow>();
  for (const row of dailyStats) {
    statsByDate.set(row.stat_date, row);
  }

  // Fallback/supplement focus minutes from completed focus sessions per local day
  const sessionMinutesByDate = new Map<string, number>();
  for (const s of sessions) {
    if (s.status !== "completed") continue;
    const dt = new Date(s.completedAt || s.startedAt);
    if (Number.isNaN(dt.getTime())) continue;
    const key = getLocalDateKey(dt);
    sessionMinutesByDate.set(
      key,
      (sessionMinutesByDate.get(key) ?? 0) + s.durationMinutes
    );
  }

  const days: WeeklyFocusDay[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const key = addDaysToKey(todayKey, offset);
    const [y, m, d] = key.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const stat = statsByDate.get(key);
    const sessionMins = sessionMinutesByDate.get(key) ?? 0;
    days.push({
      date: key,
      day: dt.toLocaleDateString("en-US", { weekday: "short" }),
      minutes: Math.max(stat?.focus_minutes ?? 0, sessionMins),
      tasksCompleted: stat?.completed_tasks ?? 0,
      isToday: offset === 0,
    });
  }
  return days;
}

export function computeStreaks(
  dailyStats: DailyStatRow[],
  sessions: FocusSession[],
  tasks: Task[],
  todayKey: string
): { currentStreak: number; personalBest: number } {
  const activeDates = new Set<string>();

  for (const row of dailyStats) {
    if (row.focus_minutes > 0 || row.completed_tasks > 0) {
      activeDates.add(row.stat_date);
    }
  }

  for (const s of sessions) {
    if (s.status === "completed") {
      const dt = new Date(s.completedAt || s.startedAt);
      if (!Number.isNaN(dt.getTime())) {
        activeDates.add(getLocalDateKey(dt));
      }
    }
  }

  if (tasks.some((t) => t.status === "Completed")) {
    // Only count completed task timestamps if no stat row already tracks them
    for (const t of tasks) {
      if (t.status === "Completed") {
        const dt = new Date(t.createdAt);
        if (!Number.isNaN(dt.getTime())) {
          activeDates.add(getLocalDateKey(dt));
        }
      }
    }
  }

  if (activeDates.size === 0) {
    return { currentStreak: 0, personalBest: 0 };
  }

  // Current streak: consecutive days ending today (or yesterday if nothing logged yet today)
  let cursor = activeDates.has(todayKey)
    ? todayKey
    : addDaysToKey(todayKey, -1);
  let currentStreak = 0;
  while (activeDates.has(cursor)) {
    currentStreak++;
    cursor = addDaysToKey(cursor, -1);
  }

  // Personal best across all sorted active dates
  const sorted = Array.from(activeDates).sort();
  let best = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const key of sorted) {
    if (prevKey && addDaysToKey(prevKey, 1) === key) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevKey = key;
  }

  return {
    currentStreak,
    personalBest: Math.max(best, currentStreak),
  };
}

export function computeMostProductiveWindow(
  sessions: FocusSession[]
): string | null {
  const completed = sessions.filter((s) => s.status === "completed");
  if (completed.length === 0) return null;

  const hourTotals = new Array<number>(24).fill(0);
  for (const s of completed) {
    const dt = new Date(s.startedAt);
    if (Number.isNaN(dt.getTime())) continue;
    hourTotals[dt.getHours()] += s.durationMinutes;
  }

  let bestHour = 0;
  let bestSum = -1;
  for (let h = 0; h < 23; h++) {
    const sum = hourTotals[h] + hourTotals[h + 1];
    if (sum > bestSum) {
      bestSum = sum;
      bestHour = h;
    }
  }

  if (bestSum <= 0) return null;

  const formatHour = (h: number) => {
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:00 ${period}`;
  };

  return `${formatHour(bestHour)}–${formatHour((bestHour + 2) % 24)}`;
}
