"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PlusCircle,
  Search,
  Pencil,
  Trash2,
  Calendar,
  Star,
  CalendarCheck,
  Timer,
  ClipboardList,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useFocusMate } from "@/context/FocusMateContext";
import { Task, TaskPriority, TaskStatus } from "@/types/focus-mate";
import { formatDisplayDate, getLocalDateKey } from "@/lib/focus-helpers";

export default function MyTasksPage() {
  const router = useRouter();
  const {
    state,
    addTask,
    updateTask,
    deleteTask,
    cycleTaskStatus,
    toggleTop3,
    toggleDailyPlannerSlot,
    setActiveFocusTask,
  } = useFocusMate();

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [status, setStatus] = useState<TaskStatus>("To-Do");
  const [goalId, setGoalId] = useState<string>("");
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(30);

  // Delete confirmation modal state
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tasks.filter((t) => {
      const matchesQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const matchesP =
        priorityFilter === "All" || t.priority === priorityFilter;
      const matchesS = statusFilter === "All" || t.status === statusFilter;
      return matchesQ && matchesP && matchesS;
    });
  }, [state.tasks, search, priorityFilter, statusFilter]);

  function openCreateModal() {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setDueDate(getLocalDateKey());
    setPriority("Medium");
    setStatus("To-Do");
    setGoalId("");
    setEstimatedMinutes(30);
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setDueDate(task.dueDate || getLocalDateKey());
    setPriority(task.priority);
    setStatus(task.status);
    setGoalId(task.goalId ?? "");
    setEstimatedMinutes(task.estimatedMinutes);
    setModalOpen(true);
  }

  async function handleSaveTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.id, {
          title: title.trim(),
          description: description.trim(),
          dueDate: dueDate || "",
          priority,
          status,
          goalId: goalId || undefined,
          estimatedMinutes,
        });
        setModalOpen(false);
      } else {
        const res = await addTask({
          title,
          description,
          dueDate,
          priority,
          status,
          goalId: goalId || undefined,
          estimatedMinutes,
        });
        if (res.ok) setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleFocusTask(taskId: string) {
    setActiveFocusTask(taskId);
    router.push("/focus-room");
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto flex flex-col gap-gutter-lg">
        {/* Page Header */}
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-display text-display-lg text-dark-navy">
              My Tasks
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Organize responsibilities, set priorities, and track every
              deliverable.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add New Task</span>
          </button>
        </header>

        {/* Search & Filters Bar */}
        <section className="bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end">
          <div className="md:col-span-6">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Search tasks
              </span>
              <div className="relative flex items-center">
                <Search className="w-5 h-5 absolute left-3.5 text-light-on-surface-variant" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title or description..."
                  className="w-full pl-11 pr-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy placeholder:text-light-on-surface-variant font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
                />
              </div>
            </label>
          </div>
          <div className="md:col-span-3">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Filter by priority
              </span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
              >
                <option value="All">All Priorities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>
          </div>
          <div className="md:col-span-3">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Filter by status
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="To-Do">To-Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
          </div>
        </section>

        {/* Task Cards Grid */}
        {filteredTasks.length === 0 ? (
          <section className="bg-pure-white rounded-xl p-12 border border-light-outline-variant card-shadow flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-16 h-16 rounded-full bg-light-primary-soft text-royal-purple flex items-center justify-center">
              <ClipboardList className="w-8 h-8" />
            </div>
            <h2 className="font-headline text-headline-lg text-dark-navy">
              {state.tasks.length === 0
                ? "No tasks yet"
                : "No matching tasks found"}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {state.tasks.length === 0
                ? "Add your first task to start organizing your priorities, goals, and daily queue."
                : "Try adjusting your search or filter criteria, or add a brand new task to keep your momentum going."}
            </p>
            {state.tasks.length === 0 ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-gutter-xs px-gutter-lg py-2.5 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-md cursor-pointer"
              >
                Create First Task
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPriorityFilter("All");
                  setStatusFilter("All");
                }}
                className="mt-gutter-xs px-gutter-lg py-2.5 rounded-md bg-light-primary-soft text-deep-purple font-label text-label-md hover:bg-light-surface-container-highest cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </section>
        ) : (
          <section
            aria-label="Task list"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
          >
            {filteredTasks.map((task) => {
              const linkedGoal = state.goals.find((g) => g.id === task.goalId);
              return (
                <article
                  key={task.id}
                  className="h-full bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col justify-between gap-gutter-md hover:border-lavender transition-colors"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <PriorityBadge priority={task.priority} />
                      <div className="flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => void toggleTop3(task.id)}
                          title={
                            task.isTop3
                              ? "Pinned to Top 3 Focus"
                              : "Pin to Top 3 Focus"
                          }
                          aria-label="Toggle Top 3 Focus"
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT transition-colors cursor-pointer ${
                            task.isTop3
                              ? "bg-warning-container text-warm-orange"
                              : "bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-primary-soft hover:text-royal-purple"
                          }`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              task.isTop3 ? "fill-current" : ""
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleDailyPlannerSlot(task.id)}
                          title={
                            task.inDailyPlanner
                              ? "In Daily Planner"
                              : "Add to Daily Planner"
                          }
                          aria-label="Toggle Daily Planner"
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT transition-colors cursor-pointer ${
                            task.inDailyPlanner
                              ? "bg-teal-container text-on-teal-container"
                              : "bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-primary-soft hover:text-royal-purple"
                          }`}
                        >
                          <CalendarCheck className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          aria-label="Edit task"
                          className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-dark-navy hover:bg-light-primary-soft hover:text-royal-purple transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTaskToDelete(task)}
                          aria-label="Delete task"
                          className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-dark-navy hover:bg-light-error-container hover:text-light-error transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </header>

                    <h2 className="font-title text-title-lg text-dark-navy">
                      {task.title}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {task.description || "No additional notes."}
                    </p>

                    {linkedGoal && (
                      <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full bg-light-surface-container text-deep-purple font-body text-xs">
                        Goal: {linkedGoal.title}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDisplayDate(task.dueDate)}</span>
                      </span>
                      <StatusBadge
                        status={task.status}
                        onClick={() => void cycleTaskStatus(task.id)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleFocusTask(task.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-DEFAULT bg-light-surface-container-low text-royal-purple font-label text-label-md hover:bg-light-primary-soft transition-colors cursor-pointer"
                    >
                      <Timer className="w-4 h-4" />
                      <span>Focus in Focus Room</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Add / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? "Edit Task" : "Add New Task"}
        subtitle="Set clear details and link to a goal if desired."
      >
        <form onSubmit={handleSaveTask} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-navy">
              Task title
            </span>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Draft biology lab report"
              className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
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
              placeholder="Short actionable details..."
              className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Due date
              </span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Priority
              </span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
              >
                <option value="To-Do">To-Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-navy">
                Estimated minutes
              </span>
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={estimatedMinutes}
                onChange={(e) =>
                  setEstimatedMinutes(Number(e.target.value) || 25)
                }
                className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
              />
            </label>
          </div>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-dark-navy">
              Link to Goal (optional)
            </span>
            <select
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full px-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-md focus:border-royal-purple focus:outline-none"
            >
              <option value="">No linked goal</option>
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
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
                : editingTask
                  ? "Save Changes"
                  : "Create Task"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={() => {
          if (taskToDelete) void deleteTask(taskToDelete.id);
        }}
        title="Delete Task?"
        message={
          taskToDelete
            ? `Are you sure you want to delete "${taskToDelete.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Task"
        variant="danger"
      />
    </AppShell>
  );
}
