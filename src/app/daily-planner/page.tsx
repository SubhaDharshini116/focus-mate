"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Play,
  CheckCircle2,
  Check,
  Plus,
  X,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge } from "@/components/Badges";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useFocusMate } from "@/context/FocusMateContext";
import { Task } from "@/types/focus-mate";

export default function DailyPlannerPage() {
  const {
    state,
    todayLabels,
    toggleTaskCompleted,
    toggleDailyPlannerSlot,
    setActiveFocusTask,
  } = useFocusMate();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [taskToRemove, setTaskToRemove] = useState<Task | null>(null);
  const [selectedSlotTime, setSelectedSlotTime] = useState("4:30 PM");

  const top3Tasks = useMemo(
    () => state.tasks.filter((t) => t.isTop3).slice(0, 3),
    [state.tasks]
  );

  const plannedTasks = useMemo(
    () => state.tasks.filter((t) => t.inDailyPlanner).slice(0, 5),
    [state.tasks]
  );

  const availableTasks = useMemo(
    () => state.tasks.filter((t) => !t.inDailyPlanner),
    [state.tasks]
  );

  const completedPlanned = plannedTasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const pct =
    plannedTasks.length > 0
      ? Math.round((completedPlanned / plannedTasks.length) * 100)
      : 0;

  const totalEstMinutes = plannedTasks.reduce(
    (acc, t) => acc + (t.estimatedMinutes || 30),
    0
  );
  const estHours = Math.floor(totalEstMinutes / 60);
  const estMins = totalEstMinutes % 60;

  const slotsFull = plannedTasks.length >= 5;

  const firstPendingPlanned =
    plannedTasks.find((t) => t.status !== "Completed") ?? plannedTasks[0];

  const todayFullLabel = todayLabels.fullToday;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-lg">
        {/* Header & Today's Date */}
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <span className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-light-primary-soft text-deep-purple font-label text-label-md mb-gutter-xs">
              <CalendarDays className="w-4 h-4" />
              <span>{todayFullLabel}</span>
            </span>
            <h1 className="font-display text-display-lg text-dark-navy">
              Daily Planner
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Focus on what matters most—capped at 5 planned tasks per day to
              prevent overwhelm.
            </p>
          </div>
          <Link
            href="/focus-room"
            onClick={() => {
              if (firstPendingPlanned) {
                setActiveFocusTask(firstPendingPlanned.id);
              }
            }}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start Planned Focus</span>
          </Link>
        </header>

        {/* Daily Planning Overview & Task Completion Progress */}
        <section className="bg-pure-white rounded-xl p-6 sm:p-gutter-xl border border-light-outline-variant card-shadow grid grid-cols-1 md:grid-cols-12 items-center gap-gutter-lg">
          <div className="md:col-span-7 flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg text-dark-navy">
              Daily Planning Overview
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              You have{" "}
              <strong className="text-deep-purple tabular-nums">
                {plannedTasks.length} / 5
              </strong>{" "}
              planned tasks in your queue today. Estimated deep work:{" "}
              <strong className="text-on-teal-container tabular-nums">
                {estHours}h {estMins}m
              </strong>
              .
            </p>
          </div>
          <div className="md:col-span-5 flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-dark-navy">
                Task Completion Progress
              </span>
              <span className="font-label text-label-md text-on-success-container tabular-nums">
                {pct}% ({completedPlanned}/{plannedTasks.length})
              </span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-light-surface-container overflow-hidden">
              <div
                className="h-full rounded-full bg-success-green transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Two Columns: Today's Top 3 Focus + Daily Task Queue (Max 5) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Today's Top 3 Focus */}
          <article className="lg:col-span-5 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <h2 className="font-headline text-headline-lg text-dark-navy">
                Today&apos;s Top 3 Focus
              </h2>
              <span className="px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                Must Win
              </span>
            </header>
            <div className="flex flex-col gap-gutter-sm">
              {top3Tasks.length === 0 ? (
                <div className="p-gutter-lg rounded-md bg-light-surface-container-low border border-dashed border-lavender text-center">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    No Top 3 tasks pinned yet. Star up to 3 priorities in{" "}
                    <Link
                      href="/tasks"
                      className="text-royal-purple font-label hover:underline"
                    >
                      My Tasks
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                top3Tasks.map((task, idx) => {
                  const isDone = task.status === "Completed";
                  const isUpNext =
                    !isDone &&
                    top3Tasks.findIndex((t) => t.status !== "Completed") === idx;

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => void toggleTaskCompleted(task.id)}
                      className={`w-full text-left p-gutter-md rounded-md border flex items-center justify-between gap-gutter-sm transition-colors cursor-pointer ${
                        isDone
                          ? "bg-light-surface-container-low border-light-outline-variant"
                          : isUpNext
                            ? "bg-pure-white border-lavender"
                            : "bg-pure-white border-light-outline-variant hover:border-lavender"
                      }`}
                    >
                      <span
                        className={`font-body text-body-md truncate ${
                          isDone
                            ? "text-light-on-surface-variant line-through"
                            : isUpNext
                              ? "text-dark-navy font-semibold"
                              : "text-dark-navy"
                        }`}
                      >
                        {idx + 1}. {task.title}
                      </span>
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-success-green shrink-0" />
                      ) : isUpNext ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-teal-container text-on-teal-container font-label text-label-md shrink-0">
                          Up Next
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-light-primary-soft text-deep-purple font-label text-label-md shrink-0">
                          Queued
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </article>

          {/* Daily Task Queue (Maximum 5 planned tasks per day) */}
          <article className="lg:col-span-7 h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-headline-lg text-dark-navy">
                    Daily Task Queue
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Maximum 5 planned tasks per day
                  </p>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <span
                    className={`px-3 py-1 rounded-full font-label text-label-md tabular-nums ${
                      slotsFull
                        ? "bg-light-primary-soft text-deep-purple"
                        : "bg-teal-container text-on-teal-container"
                    }`}
                  >
                    {plannedTasks.length} / 5 Slots Used
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-DEFAULT bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-md hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Task</span>
                  </button>
                </div>
              </header>

              <div className="flex flex-col gap-gutter-sm">
                {plannedTasks.length === 0 ? (
                  <div className="p-gutter-lg rounded-md bg-light-surface-container-low border border-dashed border-lavender text-center">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Your Daily Queue is clear. Add up to 5 focused tasks to
                      structure your day.
                    </p>
                  </div>
                ) : (
                  plannedTasks.map((task) => {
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
                        <div className="flex items-center gap-gutter-md min-w-0 flex-1">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isDone}
                            onClick={() => void toggleTaskCompleted(task.id)}
                            className={`w-5 h-5 rounded-sm border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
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
                            className={`font-body text-body-md truncate cursor-pointer ${
                              isDone
                                ? "text-light-outline line-through"
                                : "text-dark-navy"
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-gutter-sm shrink-0">
                          <span
                            className={`font-body text-body-sm tabular-nums ${
                              !isDone && task.priority === "High"
                                ? "text-royal-purple font-semibold"
                                : "text-light-on-surface-variant"
                            }`}
                          >
                            {task.plannerTime || "Scheduled"} ·{" "}
                            {task.estimatedMinutes}m
                          </span>
                          <button
                            type="button"
                            onClick={() => setTaskToRemove(task)}
                            aria-label={`Remove ${task.title} from daily queue`}
                            title="Remove from queue"
                            className="w-7 h-7 rounded-sm bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </article>
        </section>
      </div>

      {/* Add Task to Daily Queue Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Task to Today's Queue"
        subtitle="Select from your tasks (maximum 5 tasks per day to keep your focus sharp)."
      >
        {slotsFull ? (
          <div className="p-gutter-md rounded-lg bg-warning-container/60 border border-warm-orange/30 flex items-start gap-gutter-sm">
            <AlertCircle className="w-5 h-5 text-warm-orange shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-warning-container">
                Daily Limit Reached (5 / 5 Slots Used)
              </span>
              <p className="font-body text-body-sm text-on-warning-container">
                Remove a task from today&apos;s queue before adding another one
                to stay focused and avoid overwhelm.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Time slot
              </span>
              <select
                value={selectedSlotTime}
                onChange={(e) => setSelectedSlotTime(e.target.value)}
                className="w-full px-gutter-md py-2.5 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md"
              >
                <option value="8:00 AM">8:00 AM</option>
                <option value="9:00 AM">9:00 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="1:00 PM">1:00 PM</option>
                <option value="2:30 PM">2:30 PM</option>
                <option value="4:30 PM">4:30 PM</option>
                <option value="6:00 PM">6:00 PM</option>
              </select>
            </label>

            <div className="flex flex-col gap-gutter-sm max-h-64 overflow-y-auto">
              {availableTasks.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant text-center py-4">
                  All existing tasks are already in your queue! Create more in{" "}
                  <Link
                    href="/tasks"
                    className="text-royal-purple font-label hover:underline"
                  >
                    My Tasks
                  </Link>
                  .
                </p>
              ) : (
                availableTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      void toggleDailyPlannerSlot(t.id, selectedSlotTime);
                      setAddModalOpen(false);
                    }}
                    className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant hover:border-royal-purple flex items-center justify-between gap-gutter-sm text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-label text-label-md text-dark-navy truncate">
                        {t.title}
                      </div>
                      <div className="font-body text-body-sm text-light-on-surface-variant">
                        {t.estimatedMinutes}m est. · {t.status}
                      </div>
                    </div>
                    <PriorityBadge priority={t.priority} />
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Remove from Queue Confirmation Modal */}
      <ConfirmModal
        open={Boolean(taskToRemove)}
        onClose={() => setTaskToRemove(null)}
        onConfirm={() => {
          if (taskToRemove) void toggleDailyPlannerSlot(taskToRemove.id);
        }}
        title="Remove from Daily Queue?"
        message={
          taskToRemove
            ? `Remove "${taskToRemove.title}" from today's planned queue? It will remain safely in My Tasks.`
            : ""
        }
        confirmLabel="Remove from Queue"
        variant="warning"
      />
    </AppShell>
  );
}
