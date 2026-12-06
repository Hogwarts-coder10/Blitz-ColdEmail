import React, { useState } from "react";
import {
  UploadCloud,
  FileText,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  SkipForward,
  LogOut,
} from "lucide-react";
import { api } from "../api";

const SAMPLE_BIO = `V SS Karthik
karthik@example.com
B.Tech Computer Science, VIT-AP University (2023-2027)
Contributed to SunPy open-source coordinates refactoring (PR #8800) and GDG Design/CP teams.
Skills: Python, C++, C, FastAPI, React, TypeScript, PyTorch, NumPy, SciPy, SQLite, Linux, Distributed Systems, Open Source
Projects:
- Built GlassBoxML, an interpretable machine learning library from scratch in Python, NumPy, and SciPy published on PyPI.
- Built CDSA, a memory-safe C data structures library (Adaptive Radix Tree, Robin Hood HashMap) verified with Valgrind.
- Built AnchorMed, an offline-first medical inventory app powered by a custom B-Tree + Write-Ahead Log storage engine.`;

export default function ResumeUploadPage({
  user,
  onUploadComplete,
  onSkipToWorkspace,
  onLogout,
}) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const processPdfFile = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a valid .pdf resume file, or paste your resume text below.");
      return;
    }
    setSelectedFileName(file.name);
    setLoading(true);
    setError("");
    try {
      const updated = await api.parsePdf(file);
      onUploadComplete(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processPdfFile(file);
  };

  const handleAnalyzeText = async (e) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    setLoading(true);
    setError("");
    try {
      const updated = await api.parseText({
        text: rawText,
        name: user?.name && user.name !== "Builder Guest" ? user.name : undefined,
        email: user?.email || undefined,
      });
      onUploadComplete(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-zinc-50 text-zinc-950 flex flex-col">
      {/* Top Progress Header */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white font-mono text-xs font-bold">
              B
            </span>
            <span className="font-mono text-xs font-semibold tracking-widest">BLITZ</span>
            <span className="ml-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-blue-700">
              Step 2 of 2 · Signal Ingestion
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onSkipToWorkspace}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500 transition hover:text-zinc-950"
            >
              Skip to Workspace
              <SkipForward className="h-3.5 w-3.5" />
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-950"
              >
                <LogOut className="h-3 w-3" />
                Switch Account
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Centered Upload Canvas */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-600">
            Welcome{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-zinc-950">
            Upload your resume to rank founders
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed text-zinc-600">
            Blitz parses your PDF locally with <code className="font-mono text-zinc-800">pypdf</code>, extracts your technical stack and proof-of-work projects, and scores every Indian startup in the index.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-mono text-xs text-rose-800">
            {error}
          </div>
        )}

        {/* Drag-and-Drop PDF Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`relative rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
            dragActive
              ? "border-blue-600 bg-blue-50/60"
              : "border-zinc-300 bg-white hover:border-blue-400"
          }`}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600">
            <UploadCloud className="h-6 w-6" />
          </div>

          <h2 className="mt-4 text-base font-bold text-zinc-950">
            {loading && selectedFileName
              ? `Extracting signals from ${selectedFileName}...`
              : "Drag & drop your resume PDF here"}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            100% local extraction · Never uploaded to external cloud parsers
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800">
              <FileText className="h-3.5 w-3.5" />
              Select PDF File
              <input
                type="file"
                accept="application/pdf"
                disabled={loading}
                onChange={(e) => processPdfFile(e.target.files?.[0])}
                className="hidden"
              />
            </label>

            <button
              type="button"
              disabled={loading}
              onClick={() => setRawText(SAMPLE_BIO)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 font-mono text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Fill Sample Builder CV
            </button>
          </div>
        </div>

        {/* Paste Text Alternative */}
        <form
          onSubmit={handleAnalyzeText}
          className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold text-zinc-800">
              Or paste raw resume / GitHub bio text
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Editable in next step
            </span>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste your skills, projects, open-source PRs, and university background..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || !rawText.trim()}
              className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:opacity-40"
            >
              {loading ? "Parsing & Ranking..." : "Extract Signal & Enter Workspace"}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
