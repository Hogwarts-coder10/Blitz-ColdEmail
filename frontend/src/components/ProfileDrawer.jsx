import React from "react";
import { X, ExternalLink, ShieldCheck, Sparkles, Building2, GraduationCap } from "lucide-react";

export default function ProfileDrawer({ founder, onClose, onDraft }) {
    if (!founder) return null;
    const { startup } = founder;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
        <div className="flex h-full w-full max-w-xl flex-col justify-between overflow-y-auto border-l border-zinc-800 bg-[#111114] p-6">
        <div className="space-y-6">
        <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
        <div>
        <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">
        Step 03 · Founder & Startup Deep Dive
        </span>
        <h2 className="mt-1 font-serif text-2xl text-zinc-50">{founder.full_name}</h2>
        <p className="text-sm text-zinc-400">
        {founder.role} · {startup.name} ({startup.city})
        </p>
        </div>
        <button
        type="button"
        onClick={onClose}
        className="rounded-lg border border-zinc-800 p-2 text-zinc-400 hover:text-white"
        aria-label="Close profile drawer"
        >
        <X className="h-4 w-4" />
        </button>
        </div>

        {/* Founder Bio & Pedigree */}
        <section className="space-y-3">
        <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
        Founder Background
        </h3>
        <p className="text-sm leading-relaxed text-zinc-200">{founder.bio}</p>
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
        <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-zinc-300">
        <GraduationCap className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>{founder.education || "Independent Builder"}</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-zinc-300">
        <Building2 className="h-4 w-4 shrink-0 text-sky-400" />
        <span>{founder.past_companies.join(", ") || "Startup Founder"}</span>
        </div>
        </div>
        </section>

        {/* Public Hook */}
        <section className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-1.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-300">
        Personalization Hook
        </p>
        <p className="text-xs leading-relaxed text-zinc-200">{founder.public_hook}</p>
        </section>

        {/* Startup Intelligence */}
        <section className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
        <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">{startup.name}</h3>
        <span className="font-mono text-xs text-zinc-400">{startup.stage}</span>
        </div>
        <p className="text-xs text-zinc-300">{startup.why_interesting}</p>
        <p className="font-mono text-[11px] text-zinc-500">Source: {startup.source_note}</p>
        </section>

        {/* Email Discovery & MX Verification */}
        <section className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
        <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
        Email Discovery & MX Check
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
        <ShieldCheck className="h-3.5 w-3.5" />
        {founder.mx_provider} ({founder.email_confidence}%)
        </span>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
        {founder.email_patterns.map((pat, i) => (
            <span
            key={pat}
            className={`rounded px-2 py-1 font-mono text-xs ${
                i === 0
                ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border border-zinc-800 bg-zinc-900 text-zinc-400"
            }`}
            >
            {pat}
            </span>
        ))}
        </div>
        </section>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-4">
        {founder.linkedin_url ? (
            <a
            href={founder.linkedin_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
            >
            LinkedIn Profile <ExternalLink className="h-3.5 w-3.5" />
            </a>
        ) : (
            <span />
        )}

        <button
        type="button"
        onClick={() => onDraft(founder)}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
        >
        <Sparkles className="h-3.5 w-3.5" />
        Draft Cold Email →
        </button>
        </div>
        </div>
        </div>
    );
}
