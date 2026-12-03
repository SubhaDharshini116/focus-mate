"use client";

import React, { useState } from "react";
import {
  CalendarRange,
  Smartphone,
  MessageSquare,
  Layers,
  Tag,
  TrendingUp,
  Rocket,
  Plus,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useFocusMate } from "@/context/FocusMateContext";
import { computeMostProductiveWindow } from "@/lib/focus-helpers";

export default function InsightsPage() {
  const { state, todayLabels, logDistraction, resetDistractions } =
    useFocusMate();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const avgFocusMinutes = Math.round(
    state.weeklyHistory.reduce((acc, d) => acc + d.minutes, 0) /
      Math.max(1, state.weeklyHistory.length)
  );
  const weeklyCompletedTasks = state.weeklyHistory.reduce(
    (acc, d) => acc + d.tasksCompleted,
    0
  );
  const totalCompletedTasksAllTime = state.tasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const displayedCompletedCount = Math.max(
    weeklyCompletedTasks,
    totalCompletedTasksAllTime
  );

  const highPriorityTasks = state.tasks.filter((t) => t.priority === "High");
  const highPriorityDone = highPriorityTasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const highPriorityRate =
    highPriorityTasks.length > 0
      ? Math.round((highPriorityDone / highPriorityTasks.length) * 100)
      : 0;

  const ringCircumference = 314.16;
  const ringDashOffset =
    ringCircumference * (1 - Math.min(1, Math.max(0, highPriorityRate / 100)));

  const maxMinutes = Math.max(
    ...state.weeklyHistory.map((d) => d.minutes),
    60
  );
  const maxTasks = Math.max(
    ...state.weeklyHistory.map((d) => d.tasksCompleted),
    4
  );

  const totalDistractions = state.distractions.reduce(
    (acc, d) => acc + d.count,
    0
  );

  const completedSessions = state.sessions.filter(
    (s) => s.status === "completed"
  );
  const starterSprintCount = completedSessions.filter(
    (s) => s.isStarterSprint
  ).length;
  const twentyFiveMinSessions = state.sessions.filter(
    (s) => !s.isStarterSprint && s.durationMinutes === 25
  );
  const twentyFiveCompletedRate =
    twentyFiveMinSessions.length > 0
      ? Math.round(
          (twentyFiveMinSessions.filter((s) => s.status === "completed")
            .length /
            twentyFiveMinSessions.length) *
            100
        )
      : null;

  const peakWindow = computeMostProductiveWindow(state.sessions);
  const weekRangeLabel = todayLabels.weekRangeLabel;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-lg">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-display text-display-lg text-dark-navy">
              Productivity Insights
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Understand your focus rhythms, completion habits, and distraction
              patterns.
            </p>
          </div>
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-pure-white border border-light-outline-variant font-label text-label-md text-deep-purple card-shadow">
            <CalendarRange className="w-4 h-4" />
            <span>{weekRangeLabel}</span>
          </span>
        </header>

        {/* Top 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Daily Focus Avg
            </span>
            <span className="font-metric text-metric-lg text-royal-purple tabular-nums">
              {avgFocusMinutes}{" "}
              <span className="font-body text-body-md text-light-on-surface-variant">
                mins
              </span>
            </span>
            <span className="font-label text-label-md text-on-teal-container">
              {completedSessions.length} total completed sessions
            </span>
          </article>

          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Completed Tasks
            </span>
            <span className="font-metric text-metric-lg text-on-success-container tabular-nums">
              {displayedCompletedCount}
            </span>
            <span className="font-label text-label-md text-on-success-container">
              Across {state.goals.length} active goals
            </span>
          </article>

          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Current Streak
            </span>
            <span className="font-metric text-metric-lg text-dark-navy tabular-nums">
              {state.streakDays}{" "}
              <span className="font-body text-body-md text-light-on-surface-variant">
                days
              </span>
            </span>
            <span className="font-label text-label-md text-on-warning-container">
              Personal best: {state.personalBestStreak} days
            </span>
          </article>

          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Most Productive Time
            </span>
            <span className="font-headline text-headline-lg text-deep-purple tabular-nums">
              {peakWindow ?? "No data yet"}
            </span>
            <span className="font-label text-label-md text-on-teal-container">
              {peakWindow
                ? "Peak deep-work window"
                : "Complete a session to detect"}
            </span>
          </article>
        </section>

        {/* Weekly Productivity Chart & High Priority Rate */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <article className="lg:col-span-8 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-lg text-dark-navy">
                  Weekly Productivity Chart
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Daily focus minutes (purple) and tasks completed (teal)
                </p>
              </div>
              <div className="flex items-center gap-gutter-md">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-dark-navy">
                  <span className="w-3 h-3 rounded-full bg-royal-purple" /> Focus
                  Mins
                </span>
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-dark-navy">
                  <span className="w-3 h-3 rounded-full bg-teal" /> Tasks
                </span>
              </div>
            </header>

            <div className="grid grid-cols-7 gap-2 sm:gap-gutter-md items-end h-60 pt-gutter-lg px-2 sm:px-gutter-md bg-light-surface-container-low rounded-lg border border-light-outline-variant">
              {state.weeklyHistory.map((d) => {
                const minPct =
                  d.minutes > 0
                    ? Math.max(14, Math.round((d.minutes / maxMinutes) * 100))
                    : 5;
                const taskPct =
                  d.tasksCompleted > 0
                    ? Math.max(
                        12,
                        Math.round((d.tasksCompleted / maxTasks) * 85)
                      )
                    : 5;
                return (
                  <div
                    key={d.date}
                    title={`${d.day}: ${d.minutes}m focus, ${d.tasksCompleted} tasks`}
                    className="flex flex-col items-center gap-gutter-xs h-full justify-end pb-gutter-sm"
                  >
                    <span
                      className={`font-body text-xs sm:text-body-sm tabular-nums ${
                        d.isToday
                          ? "text-deep-purple font-semibold"
                          : "text-light-on-surface-variant"
                      }`}
                    >
                      {d.minutes}m
                    </span>
                    <div className="flex items-end gap-1 sm:gap-1.5 h-36">
                      <div
                        className={`w-3.5 sm:w-5 rounded-t-sm transition-all duration-300 ${
                          d.minutes === 0
                            ? "bg-light-outline-variant"
                            : d.minutes >= 60
                              ? "bg-royal-purple"
                              : "bg-lavender"
                        }`}
                        style={{ height: `${minPct}%` }}
                      />
                      <div
                        className={`w-3.5 sm:w-5 rounded-t-sm transition-all duration-300 ${
                          d.tasksCompleted === 0
                            ? "bg-light-outline-variant"
                            : d.isToday
                              ? "bg-success-green"
                              : "bg-teal"
                        }`}
                        style={{ height: `${taskPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-label text-xs sm:text-label-md ${
                        d.isToday ? "text-royal-purple" : "text-dark-navy"
                      }`}
                    >
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>

          {/* High-Priority Completion Rate */}
          <article className="lg:col-span-4 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md">
            <header>
              <h2 className="font-headline text-headline-lg text-dark-navy">
                High-Priority Rate
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                How reliably you finish high-priority tasks
              </p>
            </header>

            <div className="flex flex-col items-center gap-gutter-sm py-gutter-sm">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg
                  className="w-full h-full -rotate-90"
                  viewBox="0 0 120 120"
                  aria-hidden="true"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="#DCFCE7"
                    strokeWidth="12"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>
                <span className="absolute font-headline text-headline-lg text-dark-navy tabular-nums">
                  {highPriorityRate}%
                </span>
              </div>
              <span className="font-body text-body-md text-on-success-container font-semibold text-center">
                {highPriorityDone} of {highPriorityTasks.length} high-priority
                tasks done
              </span>
            </div>

            <div className="p-gutter-md rounded-lg bg-light-primary-soft text-deep-purple font-body text-body-sm text-pretty">
              {highPriorityTasks.length === 0
                ? "Tag your most impactful tasks as High Priority in My Tasks to track completion here."
                : "Completing high-priority work earlier in the day keeps your afternoon momentum steady."}
            </div>
          </article>
        </section>

        {/* Distraction Tracking & Friendly Insights */}
        <section
          id="distractions"
          className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
        >
          <article className="lg:col-span-6 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-lg text-dark-navy">
                Distraction Tracking
              </h2>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-md tabular-nums">
                  {totalDistractions} Logged This Week
                </span>
                {totalDistractions > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(true)}
                    title="Clear distraction log"
                    aria-label="Clear distraction log"
                    className="w-8 h-8 rounded-DEFAULT bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {state.distractions.map((item) => {
                const Icon =
                  item.category === "phone"
                    ? Smartphone
                    : item.category === "chat"
                      ? MessageSquare
                      : item.category === "tabs"
                        ? Layers
                        : Tag;
                const iconColor =
                  item.category === "phone"
                    ? "text-warm-orange"
                    : item.category === "chat"
                      ? "text-royal-purple"
                      : "text-teal";

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-gutter-md rounded-md bg-light-surface-container-low gap-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} />
                      <span className="font-body text-body-md text-dark-navy truncate">
                        {item.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-sm shrink-0">
                      <span className="font-label text-label-md text-dark-navy tabular-nums">
                        {item.count} {item.count === 1 ? "time" : "times"}
                      </span>
                      <button
                        type="button"
                        onClick={() => void logDistraction(item.category)}
                        title={`Log ${item.label}`}
                        aria-label={`Log ${item.label}`}
                        className="w-7 h-7 rounded-sm bg-pure-white border border-light-outline-variant text-royal-purple hover:bg-light-primary-soft flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="lg:col-span-6 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-lg text-dark-navy">
              Friendly Productivity Insights
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-start gap-gutter-md p-gutter-md rounded-md bg-teal-container/50">
                <TrendingUp className="w-6 h-6 text-teal shrink-0 mt-0.5" />
                <p className="font-body text-body-md text-dark-navy text-pretty">
                  {twentyFiveCompletedRate !== null ? (
                    <>
                      Your <strong>25-minute sessions</strong> have a{" "}
                      <strong>{twentyFiveCompletedRate}%</strong> completion
                      rate across {twentyFiveMinSessions.length} sprint
                      {twentyFiveMinSessions.length > 1 ? "s" : ""}.
                    </>
                  ) : (
                    <>
                      Try a <strong>25-minute Focus Room sprint</strong> to
                      measure your session completion rhythm.
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-start gap-gutter-md p-gutter-md rounded-md bg-light-primary-soft">
                <Rocket className="w-6 h-6 text-royal-purple shrink-0 mt-0.5" />
                <p className="font-body text-body-md text-dark-navy text-pretty">
                  {starterSprintCount > 0
                    ? `You've completed ${starterSprintCount} 5-Minute Starter sprint${starterSprintCount > 1 ? "s" : ""} — great job beating friction!`
                    : "Whenever a task feels heavy, launch a 5-Minute Starter sprint in Focus Room to build momentum."}
                </p>
              </div>
            </div>
          </article>
        </section>
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => void resetDistractions()}
        title="Clear Distraction Log?"
        message="This will remove all saved distraction records from your account."
        confirmLabel="Clear Log"
        variant="warning"
      />
    </AppShell>
  );
}
