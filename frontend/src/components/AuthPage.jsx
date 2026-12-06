import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Mail,
  User,
  Sparkles,
  ShieldCheck,
  Cpu,
} from "lucide-react";
import { api } from "../api";

export default function AuthPage({ onAuthSuccess, onBackToLanding }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res =
        mode === "register"
          ? await api.register({ name, email, password })
          : await api.login({ email, password });

      sessionStorage.removeItem("blitz_guest");
      localStorage.removeItem("blitz_guest");
      localStorage.setItem("blitz_token", res.token);
      onAuthSuccess(res.user, mode === "register");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestContinue = () => {
    const guestUser = { id: 0, name: "Builder Guest", email: "" };
    sessionStorage.setItem("blitz_guest", "1");
    onAuthSuccess(guestUser, true);
  };

  return (
    <div className="min-h-screen w-full bg-white text-zinc-950 grid lg:grid-cols-12 overflow-x-hidden">
      {/* Left Form Column */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 py-8 sm:px-14 lg:px-20">
        {/* Top Bar */}
        <div
          className="flex items-center justify-between animate-mask-up"
          style={{ animationDelay: "30ms" }}
        >
          <button
            type="button"
            onClick={onBackToLanding}
            className="group inline-flex items-center gap-2 font-mono text-xs text-zinc-500 transition hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
            Back to Overview
          </button>

          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-white font-mono text-[11px] font-bold shadow-sm">
              B
            </span>
            <span className="font-mono text-xs font-semibold tracking-widest">BLITZ</span>
          </div>
        </div>

        {/* Center Form Container */}
        <div className="mx-auto w-full max-w-md space-y-6 my-12">
          <div className="space-y-2.5">
            <div
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3 py-1 font-mono text-[10px] font-semibold text-blue-700 animate-mask-up"
              style={{ animationDelay: "80ms" }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse" />
              <span>{mode === "login" ? "WORKSPACE ACCESS" : "CREATE BUILDER ACCOUNT"}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl leading-[1.12] text-zinc-950">
              <span className="block overflow-hidden">
                <span
                  key={`line1-${mode}`}
                  className="block animate-mask-up"
                  style={{ animationDelay: "120ms" }}
                >
                  {mode === "login"
                    ? "Sign in to your"
                    : "Set up your founder"}
                </span>
              </span>
              <span className="block overflow-hidden">
                <span
                  key={`line2-${mode}`}
                  className="block animate-mask-up text-blue-600"
                  style={{ animationDelay: "200ms" }}
                >
                  {mode === "login"
                    ? "outreach desk."
                    : "outreach workspace."}
                </span>
              </span>
            </h1>

            <p
              className="text-xs leading-relaxed text-zinc-600 animate-mask-up"
              style={{ animationDelay: "260ms" }}
            >
              Your extracted CV signals, ranked founder shortlist, and outreach audit trail stay persisted locally in SQLite.
            </p>
          </div>

          {/* Sliding Segmented Mode Toggle */}
          <div
            className="relative grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 animate-mask-up"
            style={{ animationDelay: "310ms" }}
          >
            <div
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-transform duration-300 ease-out ${
                mode === "register" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition-colors duration-200 ${
                mode === "login" ? "text-zinc-950" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition-colors duration-200 ${
                mode === "register" ? "text-zinc-950" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              key={error}
              className="animate-mask-up rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-mono text-xs text-rose-800"
            >
              {error}
            </div>
          )}

          {/* Form Fields */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 animate-mask-up"
            style={{ animationDelay: "360ms" }}
          >
            {mode === "register" && (
              <div className="animate-mask-up">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Full Name
                </label>
                <div className="group relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400 transition-colors duration-200 group-focus-within:text-blue-600" />
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. V SS Karthik"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pl-10 pr-3.5 text-sm text-zinc-950 placeholder-zinc-400 transition-all duration-200 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Email Address
              </label>
              <div className="group relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400 transition-colors duration-200 group-focus-within:text-blue-600" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pl-10 pr-3.5 text-sm text-zinc-950 placeholder-zinc-400 transition-all duration-200 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Password
              </label>
              <div className="group relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-zinc-400 transition-colors duration-200 group-focus-within:text-blue-600" />
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pl-10 pr-3.5 text-sm text-zinc-950 placeholder-zinc-400 transition-all duration-200 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-xs font-semibold text-white shadow-[0_12px_30px_-8px_rgba(37,99,235,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-[0_16px_34px_-8px_rgba(37,99,235,0.55)] active:translate-y-0 disabled:opacity-50"
            >
              {loading
                ? "Authenticating..."
                : mode === "login"
                ? "Sign In & Continue"
                : "Create Account & Upload CV"}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </form>

          {/* Divider & Guest Button */}
          <div className="space-y-4 animate-mask-up" style={{ animationDelay: "430ms" }}>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-zinc-200" />
              <span className="mx-3 font-mono text-[10px] uppercase text-zinc-400">or</span>
              <div className="flex-grow border-t border-zinc-200" />
            </div>

            <button
              type="button"
              onClick={handleGuestContinue}
              className="group flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-2.5 text-xs font-semibold text-zinc-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:text-zinc-950 hover:shadow-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-600 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
              Continue with Local Guest Session
            </button>
          </div>
        </div>

        {/* Footer */}
        <p
          className="font-mono text-[11px] text-zinc-400 animate-mask-up"
          style={{ animationDelay: "480ms" }}
        >
          PBKDF2-SHA256 Session Auth · Outbound Guard Protected
        </p>
      </div>

      {/* Right Halftone Art Showcase */}
      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden border-l border-zinc-200 bg-zinc-50">
        <img
          src="/art/plate_mountain2.webp"
          alt="Halftone architectural landmark"
          className="animate-ken-burns absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.68) 65%, rgba(255,255,255,0.96) 100%)",
          }}
        />

        <div className="relative z-10 flex h-full flex-col justify-between p-14">
          {/* Top Floating Status Pills */}
          <div
            className="flex flex-wrap gap-2.5 animate-mask-up"
            style={{ animationDelay: "220ms" }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-white/90 px-3 py-1 font-mono text-[10px] font-medium text-zinc-700 shadow-sm backdrop-blur-md">
              <Cpu className="h-3 w-3 text-blue-600" />
              Hybrid TF-IDF Engine
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-white/90 px-3 py-1 font-mono text-[10px] font-medium text-zinc-700 shadow-sm backdrop-blur-md">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              Live DNS MX + Outbound Guard
            </span>
          </div>

          {/* Bottom Quote Card with Top Cobalt Sweep */}
          <div
            className="group relative overflow-hidden max-w-md rounded-2xl border border-zinc-200/90 bg-white/90 p-6 shadow-sm backdrop-blur-md space-y-2 animate-mask-up transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
            style={{ animationDelay: "340ms" }}
          >
            <span className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-blue-600 transition-transform duration-300 group-hover:scale-x-100" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-600">
              Deterministic Pipeline
            </span>
            <p className="font-serif text-2xl text-zinc-950">
              &ldquo;Upload your CV once. Blitz extracts your engineering proof of work and ranks India&apos;s top founders automatically.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
