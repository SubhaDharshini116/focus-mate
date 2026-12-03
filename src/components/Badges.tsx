import React from "react";
import { TaskPriority, TaskStatus } from "@/types/focus-mate";

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const styles: Record<TaskPriority, string> = {
    High: "bg-warning-container text-on-warning-container",
    Medium: "bg-light-primary-soft text-deep-purple",
    Low: "bg-light-surface-container text-light-on-surface-variant",
  };

  return (
    <span
      role="status"
      className={`inline-flex items-center px-3 py-1 rounded-full font-label text-label-md shrink-0 ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}

export function StatusBadge({
  status,
  onClick,
}: {
  status: TaskStatus;
  onClick?: () => void;
}) {
  const styles: Record<TaskStatus, string> = {
    Completed: "bg-success-container text-on-success-container",
    "In Progress": "bg-teal-container text-on-teal-container",
    "To-Do": "bg-light-surface-container text-dark-navy",
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title="Click to cycle status"
        className={`inline-flex items-center px-3 py-1 rounded-full font-label text-label-md shrink-0 hover:opacity-85 transition-opacity cursor-pointer ${styles[status]}`}
      >
        {status}
      </button>
    );
  }

  return (
    <span
      role="status"
      className={`inline-flex items-center px-3 py-1 rounded-full font-label text-label-md shrink-0 ${styles[status]}`}
    >
      {status}
    </span>
  );
}
