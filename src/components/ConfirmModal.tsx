"use client";

import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Sparkles, X } from "lucide-react";

export type ConfirmVariant = "danger" | "warning" | "success" | "primary";

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  hideCancel?: boolean;
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  hideCancel = false,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const iconStyles = {
    danger: "bg-light-error-container text-light-error",
    warning: "bg-warning-container text-warm-orange",
    success: "bg-success-container text-success-green",
    primary: "bg-light-primary-soft text-royal-purple",
  }[variant];

  const confirmBtnStyles = {
    danger: "bg-light-error text-pure-white hover:opacity-95",
    warning: "bg-warm-orange text-pure-white hover:opacity-95",
    success: "bg-success-green text-pure-white hover:opacity-95",
    primary:
      "bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white hover:opacity-95",
  }[variant];

  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "primary"
        ? Sparkles
        : AlertTriangle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/45 backdrop-blur-xs p-gutter-md"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-pure-white rounded-xl p-6 sm:p-gutter-xl w-full max-w-md border border-light-outline-variant shadow-2xl flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div
              className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${iconStyles}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <h2
              id="confirm-modal-title"
              className="font-headline text-title-lg text-dark-navy"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="w-8 h-8 rounded-DEFAULT bg-light-surface-container-low text-dark-navy flex items-center justify-center hover:bg-light-primary-soft cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p
          id="confirm-modal-desc"
          className="font-body text-body-md text-light-on-surface-variant text-pretty"
        >
          {message}
        </p>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
          {!hideCancel && (
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-lg py-2.5 rounded-md bg-light-primary-soft text-deep-purple font-label text-label-md hover:bg-light-surface-container-highest transition-colors cursor-pointer"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-gutter-lg py-2.5 rounded-md font-label text-label-md shadow-sm transition-opacity cursor-pointer ${confirmBtnStyles}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
