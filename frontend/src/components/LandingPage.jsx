import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  Cpu,
  FileSearch,
  Send,
  Sparkles,
  Terminal,
} from "lucide-react";

const TICKER_ITEMS = [
  "Sarvam AI · Vivek Raghavan · Google Workspace MX (91%)",
  "Simplismart · Amritanshu Jain · Speculative Decoding 2.4x",
  "Composio · Soham Ganatra · Deterministic Agent Tooling",
  "Juspay · Vimal Kumar · Hyperswitch Rust Router",
  "Skyroot Aerospace · Pawan Chandana · Vikram Telemetry",
  "Hasura · Tanmai Gopal · Federated GraphQL",
  "TrueFoundry · Nikunj Bajaj · Sub-10ms LLM Gateway",
  "Zerodha · Kailash Nadh · High-Throughput Trading",
];

const SIMULATOR_PERSONAS = [
  {
    id: "systems",
    label: "Systems & C++",
    stack: "C++20 · B-Tree & WAL · Linux",
    founderId: "founder-simplismart",
    founderName: "Amritanshu Jain",
    role: "Co-Founder & CEO",
    startup: "Simplismart",
    city: "Bengaluru",
    score: 94,
    email: "amritanshu@simplismart.ai",
    mx: "Google Workspace MX",
    tags: ["C++", "CUDA", "Inference Runtime", "Systems"],
    reason: "Shared C++/Python runtime stack + custom kernel optimization focus.",
    preview:
      "Hi Amritanshu — followed Simplismart's speculative decoding benchmarks at 2.4x throughput. I recently built low-level C++ and Python storage engines from scratch and would love to contribute...",
  },
  {
    id: "ai-ml",
    label: "AI & Foundation Models",
    stack: "PyTorch · NumPy/SciPy · OSS",
    founderId: "founder-sarvam-ai",
    founderName: "Vivek Raghavan",
    role: "Co-Founder",
    startup: "Sarvam AI",
    city: "Bengaluru",
    score: 92,
    email: "vivek@sarvam.ai",
    mx: "Google Workspace MX",
    tags: ["Python", "PyTorch", "Indic LLMs", "Open Source"],
    reason: "Shared Python/ML stack + open-source scientific Python contributions.",
    preview:
      "Hi Vivek — loved your Bengaluru Tech Summit talk on open-weights evaluation benchmarks for Indic models. I built an interpretable ML library from scratch in NumPy/SciPy and contributed to SunPy...",
  },
  {
    id: "fullstack",
    label: "Agentic DevTools",
    stack: "FastAPI · TypeScript · React",
    founderId: "founder-composio",
    founderName: "Soham Ganatra",
    role: "Co-Founder & CEO",
    startup: "Composio",
    city: "Bengaluru / SF",
    score: 91,
    email: "soham@composio.dev",
    mx: "Google Workspace MX",
    tags: ["FastAPI", "TypeScript", "Agent SDKs", "Tooling"],
    reason: "Shared FastAPI & TypeScript stack powering deterministic tool-calling.",
    preview:
      "Hi Soham — your write-up on why agent tool-calling breaks in production from schema drift resonated with me. I've shipped FastAPI + TypeScript developer tools and would love to build with Composio...",
  },
];

const STARTUP_CARDS = [
  {
    id: "founder-sarvam-ai",
    startup: "Sarvam AI",
    founder: "Vivek Raghavan",
    sector: "AI & Models",
    city: "Bengaluru",
    stage: "Series A · $41M",
    summary: "Sovereign Indic LLMs, speech models, and population-scale voice agents.",
    stack: ["Python", "PyTorch", "CUDA"],
  },
  {
    id: "founder-simplismart",
    startup: "Simplismart",
    founder: "Amritanshu Jain",
    sector: "ML Infra",
    city: "Bengaluru",
    stage: "Series A · $7M",
    summary: "Speculative decoding & custom GPU kernel inference runtime.",
    stack: ["C++", "CUDA", "Triton"],
  },
  {
    id: "founder-composio",
    startup: "Composio",
    founder: "Soham Ganatra",
    sector: "DevTools",
    city: "Bengaluru / SF",
    stage: "Seed · $4.2M",
    summary: "Deterministic tool-calling & auth sandbox infra for AI agents.",
    stack: ["Python", "TypeScript", "FastAPI"],
  },
  {
    id: "founder-juspay",
    startup: "Juspay",
    founder: "Vimal Kumar",
    sector: "Fintech & DeepTech",
    city: "Bengaluru",
    stage: "Series C",
    summary: "Open-source Rust payment router (Hyperswitch) & UPI infrastructure.",
    stack: ["Rust", "Haskell", "C++"],
  },
  {
    id: "founder-skyroot",
    startup: "Skyroot Aerospace",
    founder: "Pawan Kumar Chandana",
    sector: "Fintech & DeepTech",
    city: "Hyderabad",
    stage: "Series B · $51M",
    summary: "Vikram-series private orbital launch vehicles & real-time telemetry.",
    stack: ["C++", "Embedded Linux", "Python"],
  },
  {
    id: "founder-hasura",
    startup: "Hasura",
    founder: "Tanmai Gopal",
    sector: "DevTools",
    city: "Bengaluru",
    stage: "Series C",
    summary: "Compiler-inspired federated GraphQL & semantic SQL data layer.",
    stack: ["Haskell", "Rust", "PostgreSQL"],
  },
  {
    id: "founder-truefoundry",
    startup: "TrueFoundry",
    founder: "Nikunj Bajaj",
    sector: "ML Infra",
    city: "Bengaluru / SF",
    stage: "Series A · $19M",
    summary: "Sub-10ms LLM gateway routing & Kubernetes GPU orchestration.",
    stack: ["Python", "FastAPI", "Go"],
  },
  {
    id: "founder-zerodha-tech",
    startup: "Zerodha",
    founder: "Kailash Nadh",
    sector: "Fintech & DeepTech",
    city: "Bengaluru",
    stage: "Bootstrapped",
    summary: "High-throughput retail trading systems & FOSS United engineering.",
    stack: ["Go", "C++", "PostgreSQL"],
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Local Resume Extraction",
    badge: "pypdf + NLP",
    icon: FileSearch,
    desc: "Parses PDF resumes or raw bios into structured education, stack, and proof-of-work projects—editable before ranking.",
  },
  {
    step: "02",
    title: "Hybrid Match Scoring",
    badge: "55% TF-IDF + 45% Overlap",
    icon: Cpu,
    desc: "Blends n-gram TF-IDF cosine similarity with explicit stack, alumni, and domain overlap for explainable founder ranks.",
  },
  {
    step: "03",
    title: "Live DNS MX Verification",
    badge: "dnspython MX",
    icon: ShieldCheck,
    desc: "Synthesizes founder email permutations and resolves live Google Workspace / M365 MX records with zero paid APIs.",
  },
  {
    step: "04",
    title: "Safe Grounded Studio",
    badge: "Outbound Guard",
    icon: Send,
    desc: "Drafts under-115-word emails strictly from real hooks and routes test sends safely to your own inbox.",
  },
];

function useInView(threshold = 0.1) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, visible];
}

export default function LandingPage({
  startupCount = 20,
  founders = [],
  onEnterApp,
  onQuickExplore,
  onDraftFounder,
}) {
  const [personaId, setPersonaId] = useState("systems");
  const [sectorFilter, setSectorFilter] = useState("ALL");

  const [animatedScore, setAnimatedScore] = useState(94);
  const [typedDraft, setTypedDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const [simRef, simVisible] = useInView(0.1);
  const [cardsRef, cardsVisible] = useInView(0.08);
  const [stepsRef, stepsVisible] = useInView(0.1);

  const activePersona = useMemo(
    () => SIMULATOR_PERSONAS.find((p) => p.id === personaId) || SIMULATOR_PERSONAS[0],
    [personaId]
  );

  useEffect(() => {
    const targetScore = activePersona.score;
    const fullText = activePersona.preview;
    let currentScore = Math.max(62, targetScore - 24);
    setAnimatedScore(currentScore);

    const scoreInterval = setInterval(() => {
      currentScore += 2;
      if (currentScore >= targetScore) {
        setAnimatedScore(targetScore);
        clearInterval(scoreInterval);
      } else {
        setAnimatedScore(currentScore);
      }
    }, 18);

    let charIdx = 0;
    setTypedDraft("");
    setIsTyping(true);

    const typeInterval = setInterval(() => {
      charIdx += 3;
      if (charIdx >= fullText.length) {
        setTypedDraft(fullText);
        setIsTyping(false);
        clearInterval(typeInterval);
      } else {
        setTypedDraft(fullText.slice(0, charIdx));
      }
    }, 14);

    return () => {
      clearInterval(scoreInterval);
      clearInterval(typeInterval);
    };
  }, [activePersona]);

  const visibleStartups = useMemo(() => {
    if (sectorFilter === "ALL") return STARTUP_CARDS;
    return STARTUP_CARDS.filter((s) => s.sector === sectorFilter);
  }, [sectorFilter]);

  const handleOpenInDesk = (founderId) => {
    const found = founders.find((f) => f.id === founderId);
    if (found && onDraftFounder) {
      onDraftFounder(found);
    } else {
      onQuickExplore();
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-zinc-950 flex flex-col overflow-x-hidden">
      {/* CRISP GLASS NAVIGATION */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white font-mono text-xs font-bold shadow-sm">
              B
            </span>
            <span className="font-mono text-xs font-semibold tracking-widest text-zinc-950">
              BLITZ
            </span>
            <span className="hidden rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[10px] text-zinc-600 sm:inline-block">
              India Founder Index
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onQuickExplore}
              className="rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
            >
              Browse {startupCount} Startups
            </button>
            <button
              type="button"
              onClick={onEnterApp}
              className="group inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800"
            >
              Launch Workspace
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </header>

      {/* FULL-BLEED HALFTONE LANDMARK HERO HEADER (PLATE-NEEDLE ONLY) */}
      <section className="relative w-full overflow-hidden border-b border-zinc-200">
        <img
          src="/art/plate-needle.webp"
          alt="Halftone tower landmark"
          className="animate-ken-burns absolute inset-0 h-full w-full object-cover object-right opacity-95"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.90) 44%, rgba(255,255,255,0.32) 76%, rgba(255,255,255,0.05) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.35) 0%, transparent 55%, rgba(255,255,255,1) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-7xl px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          {/* Top Pill */}
          <div className="pb-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/90 px-3.5 py-1.5 font-mono text-[11px] font-medium text-blue-700 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              <span>Local-First · Zero API Keys · Live DNS MX</span>
            </div>
          </div>

          {/* Hero Copy */}
          <div className="max-w-2xl space-y-6">
            <h1 className="font-serif text-4xl leading-[1.06] text-zinc-950 sm:text-6xl lg:text-[64px]">
              <span className="block overflow-hidden">
                <span className="block animate-mask-up" style={{ animationDelay: "60ms" }}>
                  Cold outreach to Indian founders,
                </span>
              </span>
              <span className="block overflow-hidden">
                <span
                  className="block animate-mask-up text-blue-600"
                  style={{ animationDelay: "200ms" }}
                >
                  grounded in proof of work.
                </span>
              </span>
            </h1>

            <p
              className="max-w-xl text-base leading-relaxed text-zinc-700 animate-mask-up"
              style={{ animationDelay: "340ms" }}
            >
              Blitz extracts your engineering signal locally, ranks {startupCount} curated Indian startups by technical overlap, verifies live MX records, and drafts concise pitches with zero hallucinations.
            </p>

            <div
              className="flex flex-wrap items-center gap-3.5 pt-2 animate-mask-up"
              style={{ animationDelay: "460ms" }}
            >
              <button
                type="button"
                onClick={onEnterApp}
                className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-xs font-semibold text-white shadow-[0_12px_30px_-8px_rgba(37,99,235,0.5)] transition hover:bg-blue-500"
              >
                Upload CV & Rank Founders
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={onQuickExplore}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white/90 px-6 py-3.5 text-xs font-semibold text-zinc-800 shadow-sm backdrop-blur-md transition hover:border-zinc-400 hover:bg-white hover:text-zinc-950"
              >
                Explore {startupCount} Curated Startups
              </button>
            </div>
          </div>

          {/* Floating Metric Pills with Top Cobalt Hover Sweep */}
          <div className="mt-14 grid grid-cols-2 gap-3.5 sm:grid-cols-4 max-w-3xl">
            {[
              { label: "API Cost", val: "$0.00", sub: "100% deterministic" },
              { label: "Startup Pool", val: `${startupCount} Teams`, sub: "Hand-verified India" },
              { label: "Mail Check", val: "Live MX", sub: "Workspace / M365" },
              { label: "Safety Lock", val: "Active", sub: "Test inbox routing" },
            ].map((m, idx) => (
              <div
                key={m.label}
                style={{ animationDelay: `${520 + idx * 70}ms` }}
                className="group relative overflow-hidden rounded-xl border border-zinc-200/90 bg-white/90 px-4 py-3.5 shadow-sm backdrop-blur-md animate-mask-up transition hover:-translate-y-0.5 hover:border-blue-300"
              >
                <span className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-blue-600 transition-transform duration-300 group-hover:scale-x-100" />
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {m.label}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold text-zinc-950">{m.val}</p>
                <p className="text-[11px] text-zinc-500">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE SIGNAL MARQUEE TICKER */}
      <div className="w-full overflow-hidden border-b border-zinc-200 bg-zinc-50 py-2.5 font-mono text-[11px] text-zinc-600">
        <div className="animate-marquee flex items-center gap-10">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* MAIN PRODUCT CANVAS */}
      <main className="mx-auto w-full max-w-7xl px-6 py-20 space-y-24">
        {/* SECTION 1: INTERACTIVE APP WINDOW SIMULATOR */}
        <section
          ref={simRef}
          className={`space-y-8 transition-all duration-700 ${
            simVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                Interactive Sandbox
              </span>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
                See how Blitz ranks and writes in real time
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1.5">
              {SIMULATOR_PERSONAS.map((persona) => {
                const active = persona.id === activePersona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => setPersonaId(persona.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
                      active
                        ? "bg-white text-zinc-950 shadow-sm scale-[1.02]"
                        : "text-zinc-600 hover:text-zinc-950"
                    }`}
                  >
                    {persona.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_24px_70px_-20px_rgba(15,23,42,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="ml-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                  <Terminal className="h-3.5 w-3.5 text-blue-600" />
                  Candidate Signal: <strong className="text-zinc-800">{activePersona.stack}</strong>
                </span>
              </div>

              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 font-mono text-xs font-semibold tabular-nums text-blue-700">
                {animatedScore}% Match
              </span>
            </div>

            <div className="grid gap-6 p-6 lg:grid-cols-12 lg:p-8 bg-zinc-50/40">
              {/* Left: Founder Match Card */}
              <div className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-300 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-blue-600">
                      TOP RANKED TARGET
                    </span>
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-600">
                      {activePersona.city}
                    </span>
                  </div>
                  <h3 className="mt-2 text-2xl font-bold text-zinc-950">
                    {activePersona.founderName}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {activePersona.role} at{" "}
                    <span className="font-semibold text-zinc-800">{activePersona.startup}</span>
                  </p>
                </div>

                <div className="rounded-lg border border-zinc-200/80 bg-zinc-50 p-3.5 space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Match Rationale
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-700">{activePersona.reason}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activePersona.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] text-zinc-700"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-zinc-100 pt-3.5 font-mono text-[11px]">
                  <span className="text-zinc-600">{activePersona.email}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {activePersona.mx}
                  </span>
                </div>
              </div>

              {/* Right: Grounded Email Sheet */}
              <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-6">
                <div className="space-y-3 min-h-[155px]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-zinc-500">
                      Grounded Cold Outreach Draft
                    </span>
                    <span className="font-mono text-[10px] font-medium text-blue-600">
                      {isTyping ? "Synthesizing..." : "Zero Hallucinations Verified"}
                    </span>
                  </div>

                  <p className="font-serif text-xl leading-relaxed text-zinc-900 sm:text-[22px]">
                    &ldquo;{typedDraft}
                    {isTyping && (
                      <span className="animate-caret ml-0.5 inline-block h-5 w-[2px] bg-blue-600 align-middle" />
                    )}
                    &rdquo;
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                  <span className="text-xs text-zinc-500">
                    Strictly grounded in candidate CV + public founder hook
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenInDesk(activePersona.founderId)}
                    className="group inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                  >
                    Open in Studio
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: CURATED STARTUP CARDS GRID */}
        <section ref={cardsRef} className="space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                Curated Startup Pool
              </span>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
                Built for India&apos;s top engineering teams
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {["ALL", "AI & Models", "ML Infra", "DevTools", "Fintech & DeepTech"].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectorFilter(sec)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    sectorFilter === sec
                      ? "bg-zinc-950 text-white"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950"
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleStartups.map((item, idx) => (
              <div
                key={item.id}
                style={{ transitionDelay: `${idx * 65}ms` }}
                className={`group relative overflow-hidden flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:border-blue-400 hover:shadow-[0_18px_40px_-15px_rgba(37,99,235,0.2)] ${
                  cardsVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                }`}
              >
                <span className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-blue-600 transition-transform duration-300 group-hover:scale-x-100" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-medium text-blue-700">
                      {item.sector}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{item.city}</span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-zinc-950 group-hover:text-blue-600 transition">
                      {item.startup}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {item.founder} · <span className="text-zinc-400">{item.stage}</span>
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-600">{item.summary}</p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {item.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] text-zinc-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenInDesk(item.id)}
                    className="shrink-0 font-mono text-xs font-semibold text-blue-600 transition-transform duration-200 group-hover:translate-x-1 hover:text-blue-500"
                  >
                    Pitch →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: 4-STAGE ARCHITECTURE CARDS */}
        <section ref={stepsRef} className="space-y-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                System Architecture
              </span>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
                Four deterministic stages, zero black boxes
              </h2>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              FastAPI · SQLite WAL · Hybrid TF-IDF · dnspython
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((s, idx) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.step}
                  style={{ transitionDelay: `${idx * 80}ms` }}
                  className={`group relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 space-y-4 transition-all duration-500 hover:-translate-y-1 hover:bg-white hover:border-blue-300 hover:shadow-md ${
                    stepsVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                  }`}
                >
                  <span className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-blue-600 transition-transform duration-300 group-hover:scale-x-100" />
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[10px] text-zinc-600">
                      {s.badge}
                    </span>
                  </div>

                  <div>
                    <p className="font-mono text-[11px] text-zinc-400">STEP {s.step}</p>
                    <h3 className="mt-0.5 text-base font-bold text-zinc-950">{s.title}</h3>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* FULL-BLEED HALFTONE COASTAL FOOTER */}
      <footer className="relative mt-auto w-full overflow-hidden border-t border-zinc-200">
        <img
          src="/art/plate-spire.webp"
          alt="Halftone coastal monument footer"
          className="animate-ken-burns absolute inset-0 h-full w-full object-cover object-right opacity-95"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.90) 48%, rgba(255,255,255,0.28) 80%, rgba(255,255,255,0.05) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-7xl px-6 py-14 flex flex-col justify-between gap-10">
          <div className="max-w-xl space-y-4">
            <span className="inline-block rounded-full border border-zinc-300 bg-white/90 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-700 backdrop-blur-md">
              Ready to run end-to-end
            </span>
            <h3 className="font-serif text-3xl sm:text-4xl text-zinc-950">
              Upload your CV and generate your first grounded founder pitch in 30 seconds.
            </h3>
            <div className="pt-2">
              <button
                type="button"
                onClick={onEnterApp}
                className="group inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-3.5 text-xs font-semibold text-white shadow-md transition hover:bg-zinc-800"
              >
                Launch Correspondence Desk
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900/15 pt-5 font-mono text-[11px] text-zinc-700">
            <span>BLITZ // FOUNDER OUTREACH WORKSPACE</span>
            <span>SQLite WAL · Hybrid TF-IDF · dnspython</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
