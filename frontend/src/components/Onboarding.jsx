import React, { useEffect, useState } from "react";
import { Upload, Sparkles, CheckCircle2, Plus, X, FileText, ArrowRight } from "lucide-react";
import { api } from "../api";

const SAMPLE_BIO = `V SS Karthik
sinecos630@gmail.com
B.Tech Computer Science, VIT-AP University (2023-2027)
Contributed to SunPy open-source coordinates refactoring (PR #8800) and GDG Design/CP teams.
Skills: Python, C++, C, FastAPI, React, TypeScript, PyTorch, NumPy, SciPy, SQLite, Linux, Distributed Systems, Open Source
Projects:
- Built GlassBoxML, an interpretable machine learning library from scratch in Python, NumPy, and SciPy published on PyPI.
- Built CDSA, a memory-safe C data structures library (Adaptive Radix Tree, Robin Hood HashMap) verified with Valgrind.
- Built AnchorMed, an offline-first medical inventory app powered by a custom B-Tree + Write-Ahead Log storage engine.`;

function TagEditor({ label, items, onChange, placeholder }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const val = draft.trim();
    if (val && !items.includes(val)) {
      onChange([...items, val]);
    }
    setDraft("");
  };

  return (
    <div className="space-y-1.5">
      <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        {label}
      </label>
      <div className="flex flex-wrap gap-1.5 min-h-[42px] rounded-xl border border-zinc-200 bg-zinc-50/70 p-2">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-800 shadow-sm"
          >
            {item}
            <button
              type="button"
              onClick={() => onChange(items.filter((x) => x !== item))}
              className="text-zinc-400 hover:text-zinc-900"
              aria-label={`Remove ${item}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <div className="flex items-center gap-1 flex-1 min-w-[150px]">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={placeholder}
            className="w-full bg-transparent font-mono text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none"
          />
          {draft && (
            <button
              type="button"
              onClick={add}
              className="rounded-md bg-zinc-900 p-1 text-white hover:bg-zinc-700"
            >
              <Plus className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Onboarding({ profile, onProfileUpdated, onProceed }) {
  const [rawText, setRawText] = useState(profile?.raw_cv_text || "");
  const [form, setForm] = useState({
    name: profile?.name || "",
    email: profile?.email || "",
    education: profile?.education || [],
    past_companies: profile?.past_companies || [],
    skills: profile?.skills || [],
    interests: profile?.interests || [],
    projects: profile?.projects || [],
  });
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile && !rawText && profile.raw_cv_text) {
      setRawText(profile.raw_cv_text);
      setForm({
        name: profile.name || "",
        email: profile.email || "",
        education: profile.education || [],
        past_companies: profile.past_companies || [],
        skills: profile.skills || [],
        interests: profile.interests || [],
        projects: profile.projects || [],
      });
    }
  }, [profile]);

  const syncForm = (updated) => {
    setRawText(updated.raw_cv_text || rawText);
    setForm({
      name: updated.name || "",
      email: updated.email || "",
      education: updated.education || [],
      past_companies: updated.past_companies || [],
      skills: updated.skills || [],
      interests: updated.interests || [],
      projects: updated.projects || [],
    });
    onProfileUpdated(updated);
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");
    setStatusMsg("");
    try {
      const updated = await api.parsePdf(file);
      syncForm(updated);
      setStatusMsg(`Extracted structured facts from ${file.name} (${updated.extraction_mode})`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExtractText = async () => {
    if (!rawText.trim()) return;
    setLoading(true);
    setError("");
    setStatusMsg("");
    try {
      const updated = await api.parseText({
        text: rawText,
        name: form.name || undefined,
        email: form.email || undefined,
      });
      syncForm(updated);
      setStatusMsg(`Structured facts extracted (${updated.extraction_mode})`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndRank = async () => {
    setLoading(true);
    setError("");
    try {
      const updated = await api.updateProfile({
        ...form,
        raw_cv_text: rawText,
      });
      onProfileUpdated(updated);
      onProceed();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-3.5 shadow-sm">
        <p className="text-xs text-zinc-600">
          Upload a resume PDF or paste your bio. Extracted facts power hybrid founder ranking and grounded drafts.
        </p>
        <button
          type="button"
          onClick={() => setRawText(SAMPLE_BIO)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-800 transition hover:bg-zinc-100"
        >
          <FileText className="h-3.5 w-3.5 text-blue-600" />
          Load Sample Builder Bio
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-mono text-xs text-rose-800">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 font-mono text-xs text-blue-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4 lg:col-span-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-950">01. Resume PDF or Bio Input</h2>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-800 transition hover:bg-zinc-100">
                <Upload className="h-3 w-3 text-blue-600" />
                Upload PDF
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handlePdfUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={15}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your resume text, GitHub highlights, coursework, and projects..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={loading || !rawText.trim()}
            onClick={handleExtractText}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            {loading ? "Extracting Facts..." : "Extract Structured Facts"}
          </button>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5 lg:col-span-7">
          <h2 className="text-sm font-bold text-zinc-950">
            02. Verified Facts for Matching & Drafting
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Your Full Name
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. V SS Karthik"
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Safe Test Inbox Email
              </label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Your own inbox for test deliveries"
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 font-mono text-xs text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <TagEditor
            label="Education"
            items={form.education}
            onChange={(education) => setForm({ ...form, education })}
            placeholder="Add university..."
          />

          <TagEditor
            label="Skills & Stack"
            items={form.skills}
            onChange={(skills) => setForm({ ...form, skills })}
            placeholder="Add Python, C++, FastAPI..."
          />

          <TagEditor
            label="Past Orgs / Open-Source"
            items={form.past_companies}
            onChange={(past_companies) => setForm({ ...form, past_companies })}
            placeholder="Add SunPy, GDG..."
          />

          <TagEditor
            label="Key Projects (Proof of Work)"
            items={form.projects}
            onChange={(projects) => setForm({ ...form, projects })}
            placeholder="Add 1-line project highlight..."
          />

          <div className="pt-2 flex justify-end border-t border-zinc-100">
            <button
              type="button"
              disabled={loading}
              onClick={handleSaveAndRank}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500"
            >
              Save & Open Founder Desk
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
