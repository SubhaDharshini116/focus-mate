"use client";

import React, { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Rocket,
  Zap,
  BellOff,
  Check,
  ArrowRightLeft,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge } from "@/components/Badges";
import { Modal } from "@/components/Modal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useFocusMate } from "@/context/FocusMateContext";

const RING_RADIUS = 96;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function FocusRoomInner() {
  const searchParams = useSearchParams();
  const {
    state,
    timer,
    setActiveFocusTask,
    setTimerDuration,
    startTimer,
    pauseTimer,
    resetTimer,
    completeSessionEarly,
    clearCompletedSessionModal,
    logDistraction,
  } = useFocusMate();

  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [distractionModalOpen, setDistractionModalOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [customReason, setCustomReason] = useState("");

  // Trigger 5-minute starter sprint if navigated with ?starter=true
  useEffect(() => {
    if (searchParams.get("starter") === "true") {
      void (async () => {
        await setTimerDuration(5, true);
        await startTimer();
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const activeTask =
    state.tasks.find((t) => t.id === state.activeFocusTaskId) ??
    state.tasks.find((t) => t.status !== "Completed") ??
    state.tasks[0];

  const totalSeconds = timer.durationMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - timer.remainingSeconds);
  const progress = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;
  const dashOffset = CIRCUMFERENCE * progress;

  const mins = String(Math.floor(timer.remainingSeconds / 60)).padStart(
    2,
    "0"
  );
  const secs = String(timer.remainingSeconds % 60).padStart(2, "0");

  function handlePresetClick(minutes: number) {
    void setTimerDuration(minutes, false);
  }

  async function handleStarterSprint() {
    await setTimerDuration(5, true);
    await startTimer();
  }

  function handleResetClick() {
    if (elapsedSeconds > 0 && timer.remainingSeconds > 0) {
      setConfirmResetOpen(true);
    } else {
      void resetTimer();
    }
  }

  return (
    <AppShell variant="focus">
      <div className="max-w-5xl mx-auto flex flex-col gap-gutter-lg">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-display text-display-lg text-dark-navy">
              Focus Room
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Quiet your notifications and enter deep, distraction-free flow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <div className="px-gutter-md py-gutter-sm rounded-lg bg-pure-white border border-light-outline-variant card-shadow flex items-center gap-gutter-sm">
              <CheckCircle2 className="w-5 h-5 text-success-green" />
              <div>
                <div className="font-label text-label-md text-dark-navy tabular-nums">
                  {state.todayCompletedSessions} Sessions
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant">
                  Completed today
                </div>
              </div>
            </div>
            <div className="px-gutter-md py-gutter-sm rounded-lg bg-pure-white border border-light-outline-variant card-shadow flex items-center gap-gutter-sm">
              <Clock className="w-5 h-5 text-teal" />
              <div>
                <div className="font-label text-label-md text-dark-navy tabular-nums">
                  {state.todayFocusMinutes} Mins
                </div>
                <div className="font-body text-body-sm text-light-on-surface-variant">
                  Total focus time
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Focus Timer Card */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <article className="lg:col-span-8 bg-pure-white rounded-xl p-6 sm:p-gutter-xl border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(56,36,119,0.08)] flex flex-col items-center justify-between gap-gutter-lg">
            {/* Session Duration Selector */}
            <div className="flex flex-wrap items-center justify-center gap-gutter-sm bg-light-surface-container-low p-1.5 rounded-lg border border-light-outline-variant">
              {[15, 25, 45].map((m) => {
                const isSelected =
                  !timer.isStarterSprint && timer.durationMinutes === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handlePresetClick(m)}
                    className={
                      isSelected
                        ? "px-gutter-md py-2 rounded-DEFAULT font-label text-label-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white shadow-sm cursor-pointer"
                        : "px-gutter-md py-2 rounded-DEFAULT font-label text-label-md text-dark-navy hover:bg-pure-white transition-colors cursor-pointer"
                    }
                  >
                    {m} min
                  </button>
                );
              })}
              {timer.isStarterSprint && (
                <span className="px-gutter-md py-2 rounded-DEFAULT font-label text-label-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white shadow-sm">
                  5 min Starter
                </span>
              )}
            </div>

            {/* Large Circular Pomodoro Timer */}
            <div className="relative w-64 h-64 flex items-center justify-center">
              <svg
                className="w-full h-full -rotate-90"
                viewBox="0 0 220 220"
                aria-hidden="true"
              >
                <circle
                  cx="110"
                  cy="110"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#EDE9FE"
                  strokeWidth="14"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#7044E8"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-linear"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="font-display text-timer-display text-deep-purple tabular-nums">
                  {mins}:{secs}
                </span>
                <span className="font-label text-label-md text-on-teal-container">
                  {timer.statusText}
                </span>
              </div>
            </div>

            {/* Controls: Start, Pause, Reset */}
            <div className="flex flex-wrap items-center justify-center gap-gutter-md">
              <button
                type="button"
                onClick={() => void startTimer()}
                disabled={timer.isRunning}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3.5 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{timer.isRunning ? "Running" : "Start"}</span>
              </button>
              <button
                type="button"
                onClick={() => void pauseTimer()}
                disabled={!timer.isRunning}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-light-primary-soft text-light-on-primary-soft font-label text-label-lg hover:bg-light-surface-container-highest disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Pause className="w-5 h-5" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={handleResetClick}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-light-surface-container-low text-dark-navy font-label text-label-lg hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Reset</span>
              </button>
            </div>

            {elapsedSeconds >= 10 && (
              <button
                type="button"
                onClick={() => void completeSessionEarly()}
                className="inline-flex items-center gap-1.5 text-body-sm font-label text-on-teal-container bg-teal-container/60 hover:bg-teal-container px-4 py-2 rounded-full transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Finish &amp; Log Progress Early</span>
              </button>
            )}
          </article>

          {/* Right Column */}
          <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
            {/* Currently Selected Task */}
            <article className="bg-pure-white rounded-xl p-gutter-lg border border-light-outline-variant card-shadow flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-royal-purple">
                  Currently Selected Task
                </span>
                {activeTask && <PriorityBadge priority={activeTask.priority} />}
              </div>
              <h2 className="font-title text-title-lg text-dark-navy">
                {activeTask ? activeTask.title : "General Deep Focus"}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-balance">
                {activeTask
                  ? activeTask.description ||
                    "Stay locked in on this deliverable."
                  : "Create or select a task to tie your focus sessions to real deliverables."}
              </p>
              <button
                type="button"
                onClick={() => setSwitchModalOpen(true)}
                className="inline-flex items-center gap-1.5 font-label text-label-md text-royal-purple hover:underline pt-gutter-xs w-fit cursor-pointer"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Switch task →</span>
              </button>
            </article>

            {/* Special 5-Minute Starter Feature */}
            <article
              id="starter"
              className="bg-gradient-to-br from-royal-purple to-deep-purple rounded-xl p-gutter-lg text-pure-white shadow-md flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center gap-gutter-xs">
                <Rocket className="w-6 h-6" />
                <h2 className="font-title text-title-lg text-pure-white">
                  5-Minute Starter
                </h2>
              </div>
              <p className="font-body text-body-md text-light-on-primary-container text-pretty">
                Feeling stuck or procrastinating? Commit to just 5
                minutes—starting is the hardest part.
              </p>
              <button
                type="button"
                onClick={() => void handleStarterSprint()}
                className="mt-gutter-xs inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-pure-white text-deep-purple font-label text-label-lg hover:bg-light-primary-soft transition-colors cursor-pointer"
              >
                <Zap className="w-5 h-5 fill-current" />
                <span>Start 5-Min Sprint</span>
              </button>
            </article>

            {/* Ambient Focus Illustration + Quick Distraction Logger */}
            <article className="bg-pure-white rounded-xl p-gutter-md border border-light-outline-variant card-shadow flex flex-col items-center gap-gutter-sm">
              <Image
                src="/images/focus_room_ambient.jpg"
                alt="Calm study desk illustration"
                width={320}
                height={144}
                className="w-full h-36 object-cover rounded-lg"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant text-center">
                Stay present — one deep block at a time
              </span>
              <button
                type="button"
                onClick={() => setDistractionModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT bg-warning-container/60 text-on-warning-container font-label text-label-md hover:bg-warning-container transition-colors cursor-pointer"
              >
                <BellOff className="w-4 h-4" />
                <span>Log a Distraction</span>
              </button>
            </article>
          </div>
        </section>
      </div>

      {/* Switch Task Modal */}
      <Modal
        open={switchModalOpen}
        onClose={() => setSwitchModalOpen(false)}
        title="Select Focus Task"
        subtitle="Choose which task you are working on during this sprint."
      >
        <div className="flex flex-col gap-gutter-sm max-h-80 overflow-y-auto">
          {state.tasks.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant text-center py-6">
              No tasks created yet. You can still run a General Deep Focus
              session or add tasks in My Tasks.
            </p>
          ) : (
            state.tasks.map((t) => {
              const isSelected = t.id === activeTask?.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveFocusTask(t.id);
                    setSwitchModalOpen(false);
                  }}
                  className={`text-left p-gutter-md rounded-md border flex items-center justify-between gap-gutter-md transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-light-primary-soft border-royal-purple"
                      : "bg-pure-white border-light-outline-variant hover:border-lavender"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-label text-label-md text-dark-navy truncate">
                      {t.title}
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {t.status} · {t.estimatedMinutes}m est.
                    </div>
                  </div>
                  <PriorityBadge priority={t.priority} />
                </button>
              );
            })
          )}
        </div>
      </Modal>

      {/* Log Distraction Modal */}
      <Modal
        open={distractionModalOpen}
        onClose={() => setDistractionModalOpen(false)}
        title="Log a Distraction"
        subtitle={
          timer.activeSessionId
            ? "Linked to your active focus session so you can spot patterns in Insights."
            : "Note what broke your focus so you can spot patterns in Insights."
        }
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              void logDistraction("phone");
              setDistractionModalOpen(false);
            }}
            className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant hover:border-warm-orange text-left font-label text-label-md text-dark-navy cursor-pointer"
          >
            📱 Social &amp; Phone Notifications
          </button>
          <button
            type="button"
            onClick={() => {
              void logDistraction("chat");
              setDistractionModalOpen(false);
            }}
            className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant hover:border-royal-purple text-left font-label text-label-md text-dark-navy cursor-pointer"
          >
            💬 Unscheduled Chat Messages
          </button>
          <button
            type="button"
            onClick={() => {
              void logDistraction("tabs");
              setDistractionModalOpen(false);
            }}
            className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant hover:border-teal text-left font-label text-label-md text-dark-navy cursor-pointer"
          >
            🗂️ Context Switching / Browser Tabs
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customReason.trim()) return;
              void logDistraction("other", customReason.trim());
              setCustomReason("");
              setDistractionModalOpen(false);
            }}
            className="pt-2 border-t border-light-outline-variant flex gap-2"
          >
            <input
              type="text"
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Other reason..."
              className="flex-1 px-3 py-2 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy font-body text-body-sm focus:border-royal-purple focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-DEFAULT bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-md cursor-pointer"
            >
              Log
            </button>
          </form>
        </div>
      </Modal>

      {/* Confirm Reset Timer Modal */}
      <ConfirmModal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => void resetTimer()}
        title="Reset Focus Timer?"
        message="You have an active session in progress. Resetting will clear your current countdown without logging it."
        confirmLabel="Reset Timer"
        variant="warning"
      />

      {/* Session Completed Modal */}
      <ConfirmModal
        open={Boolean(timer.justCompletedSession)}
        onClose={clearCompletedSessionModal}
        onConfirm={clearCompletedSessionModal}
        title="Session Complete! 🎉"
        message={
          timer.justCompletedSession
            ? `Great deep work! Saved ${timer.justCompletedSession.durationMinutes} focus minutes on "${timer.justCompletedSession.taskTitle}".`
            : ""
        }
        confirmLabel="Back to Focus Room"
        variant="success"
        hideCancel
      />
    </AppShell>
  );
}

export default function FocusRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-light-background flex items-center justify-center font-headline text-title-lg text-deep-purple">
          Loading Focus Room...
        </div>
      }
    >
      <FocusRoomInner />
    </Suspense>
  );
}
