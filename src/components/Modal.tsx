"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-lg",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-navy/45 backdrop-blur-xs p-gutter-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-pure-white rounded-xl p-6 sm:p-gutter-xl w-full ${maxWidthClass} border border-light-outline-variant shadow-2xl flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto`}
      >
        <header className="flex items-start justify-between gap-gutter-md">
          <div>
            <h2
              id="modal-title"
              className="font-headline text-headline-lg text-dark-navy"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-dark-navy flex items-center justify-center hover:bg-light-primary-soft hover:text-royal-purple transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
