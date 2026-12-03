"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Zap,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Password and Confirm Password do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data.session) {
        setSuccessMsg("Account created! Redirecting to your Dashboard...");
        router.replace("/");
        return;
      }

      // Guard against duplicate email signup or Supabase Confirm Email still enabled
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setErrorMsg(
          "An account with this email already exists. Please sign in instead."
        );
        setLoading(false);
        return;
      }

      // Attempt immediate password sign-in in case session wasn't attached directly
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

      if (signInData.session) {
        setSuccessMsg("Account created! Redirecting to your Dashboard...");
        router.replace("/");
        return;
      }

      setErrorMsg(
        signInError?.message ||
          "Account was created, but an active session could not be established automatically. Please sign in on the login page."
      );
      setLoading(false);
    } catch {
      setErrorMsg(
        "Unable to connect to authentication service. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-soft-lavender via-light-surface-container-low to-light-surface-container-high flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-pure-white rounded-xl border border-light-outline-variant card-shadow overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Visual Brand Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-royal-purple to-deep-purple text-pure-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="flex flex-col gap-6">
            <Link href="/register" className="flex items-center gap-3 w-fit">
              <div className="w-11 h-11 rounded-md bg-pure-white/15 backdrop-blur-xs flex items-center justify-center text-pure-white border border-pure-white/25">
                <Zap className="w-6 h-6 fill-current" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-pure-white leading-tight">
                  Focus Mate
                </span>
                <span className="font-body text-body-sm text-light-on-primary-container leading-tight">
                  Plan. Focus. Achieve.
                </span>
              </div>
            </Link>

            <div className="flex flex-col gap-2">
              <h1 className="font-display text-headline-lg sm:text-[32px] sm:leading-[40px] text-pure-white">
                Build calm, intentional habits.
              </h1>
              <p className="font-body text-body-md text-light-on-primary-container text-pretty">
                Organize top priorities, enter distraction-free Pomodoro
                sprints, and watch your goals turn green.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="w-full max-w-[260px] rounded-lg overflow-hidden border-2 border-pure-white/25 shadow-lg bg-pure-white">
              <Image
                src="/images/goals_trophy_illustration.jpg"
                alt="Goal achievement illustration"
                width={260}
                height={195}
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
            <p className="font-body text-body-sm text-light-on-primary-container text-center">
              Your personal workspace, synced securely.
            </p>
          </div>
        </div>

        {/* Right Registration Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-display text-display-lg text-dark-navy">
                Create Account
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Start your Focus Mate productivity journey in seconds.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container flex items-start gap-gutter-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="font-body text-body-sm">{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-gutter-md rounded-md bg-success-container text-on-success-container flex items-start gap-gutter-sm"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="font-body text-body-sm">{successMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-gutter-sm"
              noValidate
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-dark-navy">
                  Full Name
                </span>
                <div className="relative flex items-center">
                  <User className="w-5 h-5 absolute left-3.5 text-light-on-surface-variant" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Maya Chen"
                    className="w-full pl-11 pr-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy placeholder:text-light-on-surface-variant font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-dark-navy">
                  Email Address
                </span>
                <div className="relative flex items-center">
                  <Mail className="w-5 h-5 absolute left-3.5 text-light-on-surface-variant" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-11 pr-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy placeholder:text-light-on-surface-variant font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-dark-navy">
                  Password
                </span>
                <div className="relative flex items-center">
                  <Lock className="w-5 h-5 absolute left-3.5 text-light-on-surface-variant" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-11 pr-11 py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy placeholder:text-light-on-surface-variant font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 text-light-on-surface-variant hover:text-royal-purple cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-dark-navy">
                  Confirm Password
                </span>
                <div className="relative flex items-center">
                  <Lock className="w-5 h-5 absolute left-3.5 text-light-on-surface-variant" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full pl-11 pr-gutter-md py-3 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant text-dark-navy placeholder:text-light-on-surface-variant font-body text-body-md focus:border-royal-purple focus:ring-2 focus:ring-lavender/40 focus:outline-none"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="mt-3 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-gradient-to-r from-royal-purple to-deep-purple text-pure-white font-label text-label-lg shadow-sm hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </form>

            <p className="font-body text-body-md text-light-on-surface-variant text-center">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-label text-royal-purple hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
