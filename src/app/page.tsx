"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sun,
  Play,
  Pause,
  Clock,
  CheckCircle2,
  Flame,
  Lightbulb,
  Rocket,
  BellOff,
  CalendarPlus,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge } from "@/components/Badges";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useFocusMate } from "@/context/FocusMateContext";
import { computeMostProductiveWindow } from "@/lib/focus-helpers";

export default function DashboardPage() {
  const {
    state,
    todayLabels,
    timer,
    toggleTaskCompleted,
    startTimer,
    pauseTimer,
    getGoalProgress,
    clearCompletedSessionModal,
  } = useFocusMate();

  const top3Tasks = useMemo(
    () => state.tasks.filter((t) => t.isTop3).slice(0, 3),
    [state.tasks]
  );

  const top3DoneCount = top3Tasks.filter(
    (t) => t.status === "Completed"
  ).length;

  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const activeTask =
    state.tasks.find((t) => t.id === state.activeFocusTaskId) ??
    state.tasks.find((t) => t.status !== "Completed") ??
    state.tasks[0];

  const mins = String(Math.floor(timer.remainingSeconds / 60)).padStart(
    2,
    "0"
  );
  const secs = String(timer.remainingSeconds % 60).padStart(2, "0");

  const maxWeeklyMinutes = Math.max(
    ...state.weeklyHistory.map((d) => d.minutes),
    60
  );

  const yesterdayMinutes =
    state.weeklyHistory.length >= 2
      ? state.weeklyHistory[state.weeklyHistory.length - 2].minutes
      : 0;
  const deltaVsYesterday = state.todayFocusMinutes - yesterdayMinutes;
  const peakWindow = computeMostProductiveWindow(state.sessions);

  const firstName = state.profile?.fullName?.split(" ")[0];
  const shortToday = todayLabels.shortToday;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-lg">
        {/* Welcome Hero Section */}
        <section className="rounded-xl bg-pure-white border border-light-outline-variant card-shadow p-6 sm:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-lg">
          <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
            <span className="inline-flex w-fit items-center gap-gutter-xs px-3 py-1 rounded-full bg-light-primary-soft text-deep-purple font-label text-label-md">
              <Sun className="w-4 h-4 fill-current text-warm-orange" />
              <span>{shortToday}</span>
            </span>
            <h1 className="font-display text-display-lg text-dark-navy text-balance">
              {firstName ? `Good Morning, ${firstName}! 👋` : "Good Morning! 👋"}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Ready to make today productive? Plan Better. Focus Deeper. Achieve
              More.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Link
                href="/focus-room"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Enter Focus Room</span>
              </Link>
              <Link
                href="/daily-planner"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-md bg-light-primary-soft text-light-on-primary-soft font-label text-label-lg hover:bg-light-surface-container-highest transition-colors"
              >
                <span>Plan My Day</span>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-4 flex justify-center">
            <Image
              src="/images/hero_welcome_illustration.jpg"
              alt="Productive workspace illustration"
              width={260}
              height={195}
              className="w-full max-w-[260px] aspect-[4/3] object-cover rounded-lg border border-light-outline-variant"
            />
          </div>
        </section>

        {/* Statistic Cards */}
        <section
          aria-label="Daily statistics"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Total Focus Minutes
              </span>
              <span className="font-metric text-metric-lg text-dark-navy tabular-nums">
                {state.todayFocusMinutes}{" "}
                <span className="font-body text-body-md text-light-on-surface-variant">
                  mins
                </span>
              </span>
              <span className="inline-flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-container text-on-teal-container font-label text-label-md">
                {deltaVsYesterday >= 0
                  ? `+${deltaVsYesterday} mins vs yesterday`
                  : `${deltaVsYesterday} mins vs yesterday`}
              </span>
            </div>
            <div className="w-14 h-14 rounded-lg bg-teal-container text-teal flex items-center justify-center shrink-0">
              <Clock className="w-7 h-7" />
            </div>
          </article>

          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Tasks Completed
              </span>
              <span className="font-metric text-metric-lg text-dark-navy tabular-nums">
                {completedTasks} / {totalTasks}
              </span>
              <span className="inline-flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                {completionRate}% completion rate
              </span>
            </div>
            <div className="w-14 h-14 rounded-lg bg-success-container text-success-green flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
          </article>

          <article className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Current Streak
              </span>
              <span className="font-metric text-metric-lg text-dark-navy tabular-nums">
                {state.streakDays}{" "}
                <span className="font-body text-body-md text-light-on-surface-variant">
                  days
                </span>
              </span>
              <span className="inline-flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                Personal best: {state.personalBestStreak} days
              </span>
            </div>
            <div className="w-14 h-14 rounded-lg bg-warning-container text-warm-orange flex items-center justify-center shrink-0">
              <Flame className="w-7 h-7 fill-current" />
            </div>
          </article>
        </section>

        {/* Main Grid: Top 3 Focus + Focus Timer */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* A. Today's Top 3 Focus */}
          <article className="lg:col-span-7 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-headline-lg text-dark-navy">
                    Today&apos;s Top 3 Focus
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Complete these three priorities to win the day
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-light-primary-soft text-deep-purple font-label text-label-md tabular-nums shrink-0">
                  {top3DoneCount} of {top3Tasks.length} done
                </span>
              </header>

              <div className="flex flex-col gap-gutter-sm">
                {top3Tasks.length === 0 ? (
                  <div className="p-gutter-lg rounded-md bg-light-surface-container-low border border-dashed border-lavender text-center flex flex-col items-center gap-2">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No Top 3 priorities pinned yet. Create a task or pin your
                      top priorities in My Tasks!
                    </p>
                    <Link
                      href="/tasks"
                      className="font-label text-label-md text-royal-purple hover:underline"
                    >
                      Go to My Tasks →
                    </Link>
                  </div>
                ) : (
                  top3Tasks.map((task) => {
                    const isDone = task.status === "Completed";
                    return (
                      <div
                        key={task.id}
                        className={`flex items-center justify-between gap-gutter-md p-gutter-md rounded-md border transition-colors ${
                          isDone
                            ? "bg-light-surface-container-low border-light-outline-variant"
                            : "bg-pure-white border-light-outline-variant hover:border-lavender"
                        }`}
                      >
                        <div className="flex items-center gap-gutter-md min-w-0">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isDone}
                            onClick={() => void toggleTaskCompleted(task.id)}
                            className={`w-5 h-5 rounded-sm border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isDone
                                ? "bg-success-green border-success-green text-pure-white"
                                : "border-lavender bg-pure-white hover:border-royal-purple"
                            }`}
                          >
                            {isDone && (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            )}
                          </button>
                          <span
                            onClick={() => void toggleTaskCompleted(task.id)}
                            className={`font-body text-body-lg truncate cursor-pointer ${
                              isDone
                                ? "text-light-outline line-through"
                                : "text-dark-navy"
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Synced with Daily Planner
              </span>
              <Link
                href="/tasks"
                className="font-label text-label-md text-royal-purple hover:underline"
              >
                View all tasks →
              </Link>
            </footer>
          </article>

          {/* B. Focus Timer */}
          <article className="lg:col-span-5 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col items-center justify-between text-center gap-gutter-md">
            <header className="w-full flex items-center justify-between">
              <h2 className="font-headline text-headline-lg text-dark-navy">
                Focus Timer
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-container text-on-teal-container font-label text-label-md">
                <span
                  className={`w-2 h-2 rounded-full bg-teal ${
                    timer.isRunning ? "animate-pulse" : ""
                  }`}
                />
                <span>{timer.durationMinutes}m Sprint</span>
              </span>
            </header>

            <Image
              src="/images/focus_timer_illustration.jpg"
              alt="Focus timer illustration"
              width={96}
              height={96}
              className="w-24 h-24 rounded-full object-cover border-2 border-light-primary-soft"
            />

            <div className="flex flex-col items-center gap-gutter-xs">
              <div className="font-display text-timer-display text-deep-purple tabular-nums">
                {mins}:{secs}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs truncate">
                Focusing on: {activeTask ? activeTask.title : "Deep Focus"}
              </p>
            </div>

            <div className="w-full grid grid-cols-2 gap-gutter-md">
              <button
                type="button"
                onClick={() => void startTimer()}
                disabled={timer.isRunning}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{timer.isRunning ? "Running" : "Start Focus"}</span>
              </button>
              <button
                type="button"
                onClick={() => void pauseTimer()}
                disabled={!timer.isRunning}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded-md bg-light-primary-soft text-light-on-primary-soft font-label text-label-lg hover:bg-light-surface-container-highest disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Pause className="w-5 h-5" />
                <span>Pause</span>
              </button>
            </div>
          </article>
        </section>

        {/* Bottom Grid: Your Goals + Productivity Insights */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* C. Your Goals */}
          <article className="lg:col-span-5 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md">
            <header className="flex items-center justify-between">
              <h2 className="font-headline text-headline-lg text-dark-navy">
                Your Goals
              </h2>
              <Link
                href="/goals"
                className="font-label text-label-md text-royal-purple hover:underline"
              >
                Manage →
              </Link>
            </header>

            <div className="flex flex-col gap-gutter-md">
              {state.goals.length === 0 ? (
                <div className="p-gutter-lg rounded-md bg-light-surface-container-low border border-dashed border-lavender text-center flex flex-col items-center gap-2">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    No goals created yet. Set your first milestone in My Goals!
                  </p>
                  <Link
                    href="/goals"
                    className="font-label text-label-md text-royal-purple hover:underline"
                  >
                    Create a Goal →
                  </Link>
                </div>
              ) : (
                state.goals.slice(0, 3).map((goal) => {
                  const { percent, completedCount, totalCount } =
                    getGoalProgress(goal);
                  const barColor =
                    goal.color === "teal"
                      ? "bg-teal"
                      : goal.color === "green"
                        ? "bg-success-green"
                        : "bg-gradient-to-r from-royal-purple to-lavender";
                  const textColor =
                    goal.color === "teal"
                      ? "text-on-teal-container"
                      : goal.color === "green"
                        ? "text-on-success-container"
                        : "text-royal-purple";

                  return (
                    <div key={goal.id} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-title-lg text-dark-navy truncate">
                          {goal.title}
                        </span>
                        <span
                          className={`font-label text-label-md tabular-nums shrink-0 ${textColor}`}
                        >
                          {percent}%
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {completedCount} of {totalCount} milestones &amp; linked
                        tasks completed
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </article>

          {/* D. Productivity Insights */}
          <article className="lg:col-span-7 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-lg text-dark-navy">
                  Productivity Insights
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Weekly focus minutes across the past 7 days
                </p>
              </div>
              <Link
                href="/insights"
                className="font-label text-label-md text-royal-purple hover:underline shrink-0"
              >
                Full report →
              </Link>
            </header>

            {/* Weekly Bar Chart */}
            <div className="grid grid-cols-7 gap-gutter-sm items-end h-44 pt-gutter-md px-gutter-sm bg-light-surface-container-low rounded-lg border border-light-outline-variant">
              {state.weeklyHistory.map((d) => {
                const heightPct =
                  d.minutes > 0
                    ? Math.max(
                        14,
                        Math.round((d.minutes / maxWeeklyMinutes) * 100)
                      )
                    : 6;
                return (
                  <div
                    key={d.date}
                    title={`${d.day}: ${d.minutes} mins • ${d.tasksCompleted} tasks`}
                    className="flex flex-col items-center gap-gutter-xs h-full justify-end pb-gutter-sm group"
                  >
                    <span className="font-body text-xs text-light-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                      {d.minutes}m
                    </span>
                    <div className="w-full flex justify-center items-end h-24">
                      <div
                        className={`w-7 sm:w-8 rounded-t-sm transition-all duration-300 ${
                          d.minutes === 0
                            ? "bg-light-outline-variant"
                            : d.isToday
                              ? "bg-teal"
                              : d.minutes >= 60
                                ? "bg-royal-purple"
                                : "bg-lavender"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`font-body text-body-sm ${
                        d.isToday
                          ? "text-dark-navy font-semibold"
                          : "text-light-on-surface-variant"
                      }`}
                    >
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Smart Insight Banner */}
            <div className="flex items-center gap-gutter-md p-gutter-md rounded-md bg-teal-container/60 border border-teal/20">
              <Lightbulb className="w-6 h-6 text-teal shrink-0" />
              <p className="font-body text-body-md text-on-teal-container text-pretty">
                {peakWindow ? (
                  <>
                    Your peak deep-work window is{" "}
                    <strong>{peakWindow}</strong>. Schedule your hardest task
                    during this window!
                  </>
                ) : (
                  <>
                    Complete a Focus Room sprint to unlock personalized insights
                    about your peak deep-work hours.
                  </>
                )}
              </p>
            </div>
          </article>
        </section>

        {/* E. Quick Actions */}
        <section aria-label="Quick Actions" className="flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-lg text-dark-navy">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <Link
              href="/focus-room?starter=true"
              className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow hover:border-royal-purple hover:bg-light-surface-container-low transition-colors flex items-center gap-gutter-md"
            >
              <div className="w-12 h-12 rounded-md bg-light-primary-soft text-royal-purple flex items-center justify-center shrink-0">
                <Rocket className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-title text-title-lg text-dark-navy">
                  5-Minute Starter
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Overcome procrastination with a tiny sprint
                </p>
              </div>
            </Link>

            <Link
              href="/insights#distractions"
              className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow hover:border-warm-orange hover:bg-warning-container/20 transition-colors flex items-center gap-gutter-md"
            >
              <div className="w-12 h-12 rounded-md bg-warning-container text-warm-orange flex items-center justify-center shrink-0">
                <BellOff className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-title text-title-lg text-dark-navy">
                  Check Distractions
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Review what interrupted your flow today
                </p>
              </div>
            </Link>

            <Link
              href="/daily-planner"
              className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow hover:border-teal hover:bg-teal-container/20 transition-colors flex items-center gap-gutter-md"
            >
              <div className="w-12 h-12 rounded-md bg-teal-container text-teal flex items-center justify-center shrink-0">
                <CalendarPlus className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-title text-title-lg text-dark-navy">
                  Plan My Day
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Curate up to 5 focused tasks for today
                </p>
              </div>
            </Link>
          </div>
        </section>
      </div>

      {/* Session Completion Modal */}
      <ConfirmModal
        open={Boolean(timer.justCompletedSession)}
        onClose={clearCompletedSessionModal}
        onConfirm={clearCompletedSessionModal}
        title="Focus Session Complete!"
        message={
          timer.justCompletedSession
            ? `Awesome work! You saved ${timer.justCompletedSession.durationMinutes} minutes focusing on "${timer.justCompletedSession.taskTitle}".`
            : ""
        }
        confirmLabel="Keep Going"
        variant="success"
        hideCancel
      />
    </AppShell>
  );
}
