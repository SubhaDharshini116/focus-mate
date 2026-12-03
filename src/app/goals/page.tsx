"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  PlusCircle,
  Trophy,
  Calendar,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Flag,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useFocusMate } from "@/context/FocusMateContext";
import { Goal, GoalColor } from "@/types/focus-mate";
import { formatDisplayDate, getLocalDateKey } from "@/lib/focus-helpers";

export default function MyGoalsPage() {
  const {
    state,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleGoalMilestone,
    toggleTaskCompleted,
    getGoalProgress,
  } = useFocusMate();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [color, setColor] = useState<GoalColor>("purple");
  const [milestonesText, setMilestonesText] = useState("");

  const overallPercent =
    state.goals.length > 0
      ? Math.round(
          state.goals.reduce(
            (acc, g) => acc + getGoalProgress(g).percent,
            0
          ) / state.goals.length
        )
      : 0;

  function openCreateModal() {
    setEditingGoal(null);
    setTitle("");
    setDescription("");
    setTargetDate(getLocalDateKey());
    setColor("purple");
    setMilestonesText("Research & outline\nFirst draft complete");
    setModalOpen(true);
  }

  function openEditModal(goal: Goal) {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description);
    setTargetDate(goal.targetDate || getLocalDateKey());
    setColor(goal.color);
    setMilestonesText(goal.milestones.map((m) => m.title).join("\n"));
    setModalOpen(true);
  }

  async function handleSaveGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;

    const lines = milestonesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      if (editingGoal) {
        const updatedMilestones = lines.map((line, i) => {
          const existing = editingGoal.milestones.find(
            (m) => m.title.toLowerCase() === line.toLowerCase()
          );
          return (
            existing ?? {
              id: `ms-${Date.now()}-${i}`,
              title: line,
              done: false,
            }
          );
        });
        await updateGoal(editingGoal.id, {
          title: title.trim(),
          description: description.trim(),
          targetDate: targetDate || "",
          color,
          milestones: updatedMilestones,
        });
      } else {
        await addGoal({
          title,
          description,
          targetDate,
          color,
          milestoneTitles: lines,
        });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-lg">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-display text-display-lg text-dark-navy">
              My Goals
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Connect daily tasks to meaningful milestones and watch your
              progress grow.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add New Goal</span>
          </button>
        </header>

        {/* Achievement Banner */}
        <section className="bg-pure-white rounded-xl p-6 sm:p-gutter-xl border border-light-outline-variant card-shadow grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-lg">
          <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
            <span className="inline-flex w-fit items-center gap-gutter-xs px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md">
              <Trophy className="w-4 h-4" />
              <span>Overall Goal Progress: {overallPercent}%</span>
            </span>
            <h2 className="font-headline text-headline-lg text-dark-navy">
              {state.goals.length} Active{" "}
              {state.goals.length === 1 ? "Goal" : "Goals"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Progress bars update automatically as you check off milestones or
              linked tasks in My Tasks and Today&apos;s Top 3 Focus.
            </p>
          </div>
          <div className="lg:col-span-4 flex justify-center">
            <Image
              src="/images/goals_trophy_illustration.jpg"
              alt="Goal achievement trophy illustration"
              width={220}
              height={165}
              className="w-full max-w-[220px] aspect-[4/3] object-cover rounded-lg border border-light-outline-variant"
            />
          </div>
        </section>

        {/* Goal Cards */}
        {state.goals.length === 0 ? (
          <section className="bg-pure-white rounded-xl p-12 border border-light-outline-variant card-shadow flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-16 h-16 rounded-full bg-light-primary-soft text-royal-purple flex items-center justify-center">
              <Flag className="w-8 h-8" />
            </div>
            <h2 className="font-headline text-headline-lg text-dark-navy">
              No goals yet
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              Create your first goal with milestones, then link tasks to track
              automatic completion progress.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-gutter-xs px-gutter-lg py-2.5 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-md cursor-pointer"
            >
              Create First Goal
            </button>
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {state.goals.map((goal) => {
              const { percent, completedCount, totalCount } =
                getGoalProgress(goal);
              const linkedTasks = state.tasks.filter(
                (t) => t.goalId === goal.id
              );

              const badgeStyle =
                goal.color === "teal"
                  ? "bg-teal-container text-on-teal-container"
                  : goal.color === "green"
                    ? "bg-success-container text-on-success-container"
                    : "bg-light-primary-soft text-deep-purple";
              const pctStyle =
                goal.color === "teal"
                  ? "text-on-teal-container"
                  : goal.color === "green"
                    ? "text-on-success-container"
                    : "text-royal-purple";
              const barStyle =
                goal.color === "teal"
                  ? "bg-teal"
                  : goal.color === "green"
                    ? "bg-success-green"
                    : "bg-gradient-to-r from-royal-purple to-lavender";

              return (
                <article
                  key={goal.id}
                  className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-md ${badgeStyle}`}
                      >
                        <Calendar className="w-4 h-4" />
                        <span>
                          Target: {formatDisplayDate(goal.targetDate)}
                        </span>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(goal)}
                          aria-label="Edit goal"
                          className="w-8 h-8 rounded-DEFAULT bg-light-surface-container-low text-dark-navy hover:bg-light-primary-soft hover:text-royal-purple flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setGoalToDelete(goal)}
                          aria-label="Delete goal"
                          className="w-8 h-8 rounded-DEFAULT bg-light-surface-container-low text-dark-navy hover:bg-light-error-container hover:text-light-error flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-title text-title-lg text-dark-navy">
                        {goal.title}
                      </h2>
                      <span
                        className={`font-headline text-headline-lg tabular-nums shrink-0 ${pctStyle}`}
                      >
                        {percent}%
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {goal.description || "No description provided."}
                    </p>

                    {/* Progress Bar */}
                    <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden my-gutter-xs">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barStyle}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    {/* Linked Tasks & Milestones */}
                    <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                      <span className="font-label text-label-md text-dark-navy">
                        Milestones &amp; Linked Tasks ({completedCount}/
                        {totalCount})
                      </span>

                      {linkedTasks.map((task) => {
                        const done = task.status === "Completed";
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => void toggleTaskCompleted(task.id)}
                            className={`flex items-center gap-2 text-left text-body-sm py-0.5 cursor-pointer ${
                              done
                                ? "text-light-on-surface-variant line-through"
                                : "text-dark-navy hover:text-royal-purple"
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-success-green shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-royal-purple shrink-0" />
                            )}
                            <span className="truncate">{task.title}</span>
                          </button>
                        );
                      })}

                      {goal.milestones.map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          onClick={() => void toggleGoalMilestone(goal.id, ms.id)}
                          className={`flex items-center gap-2 text-left text-body-sm py-0.5 cursor-pointer ${
                            ms.done
                              ? "text-light-on-surface-variant line-through"
                              : "text-dark-navy hover:text-royal-purple"
                          }`}
                        >
                          {ms.done ? (
                            <CheckCircle2 className="w-4 h-4 text-success-green shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-lavender shrink-0" />
                          )}
                          <span className="truncate">{ms.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Add / Edit Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? "Edit Goal" : "Add New Goal"}
        subtitle="Break big ambitions into clear milestones."
      >
        <form onSubmit={handleSaveGoal} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-navy">
              Goal title
            </span>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish Spring Semester Thesis"
              className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-navy">
              Description
            </span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what success looks like..."
              className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Target date
              </span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Theme accent
              </span>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value as GoalColor)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
              >
                <option value="purple">Royal Purple</option>
                <option value="teal">Teal</option>
                <option value="green">Success Green</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-navy">
              Milestones (one per line)
            </span>
            <textarea
              rows={3}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder="First milestone&#10;Second milestone"
              className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
            />
          </label>
          <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-gutter-lg py-3 rounded-md bg-light-primary-soft text-deep-purple font-label text-label-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-lg py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? "Saving..."
                : editingGoal
                  ? "Save Changes"
                  : "Save Goal"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Goal Confirmation Modal */}
      <ConfirmModal
        open={Boolean(goalToDelete)}
        onClose={() => setGoalToDelete(null)}
        onConfirm={() => {
          if (goalToDelete) void deleteGoal(goalToDelete.id);
        }}
        title="Delete Goal?"
        message={
          goalToDelete
            ? `Are you sure you want to delete "${goalToDelete.title}"? Linked tasks will remain safely in My Tasks.`
            : ""
        }
        confirmLabel="Delete Goal"
        variant="danger"
      />
    </AppShell>
  );
}
