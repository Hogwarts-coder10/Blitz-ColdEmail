import React, { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { api } from "./api";
import Onboarding from "./components/Onboarding.jsx";
import Discover from "./components/Discover.jsx";
import OutreachStudio from "./components/OutreachStudio.jsx";
import Tracker from "./components/Tracker.jsx";
import LandingPage from "./components/LandingPage.jsx";
import AuthPage from "./components/AuthPage.jsx";
import ResumeUploadPage from "./components/ResumeUploadPage.jsx";

const TABS = [
  { id: "onboarding", num: "01", label: "Background" },
  { id: "desk", num: "02", label: "Founder Desk" },
  { id: "tracker", num: "03", label: "Outreach Ledger" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("landing");
  const [postAuthTab, setPostAuthTab] = useState("upload");
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [founders, setFounders] = useState([]);
  const [outreachRecords, setOutreachRecords] = useState([]);
  const [outboxLogs, setOutboxLogs] = useState([]);
  const [health, setHealth] = useState(null);
  const [selectedFounder, setSelectedFounder] = useState(null);
  const [loadingFounders, setLoadingFounders] = useState(true);

  const refreshAll = async () => {
    setLoadingFounders(true);
    try {
      const [prof, list, outreach, outbox, sysHealth] = await Promise.all([
        api.getProfile(),
        api.getFounders(),
        api.listOutreach(),
        api.listOutbox(),
        api.health(),
      ]);
      setProfile(prof);
      setFounders(list);
      setOutreachRecords(outreach);
      setOutboxLogs(outbox);
      setHealth(sysHealth);
      setSelectedFounder((prev) => {
        if (!list.length) return null;
        if (prev) {
          return list.find((f) => f.id === prev.id) || list[0];
        }
        return list[0];
      });
    } finally {
      setLoadingFounders(false);
    }
  };

  useEffect(() => {
    refreshAll();
    localStorage.removeItem("blitz_guest");
    const savedToken = localStorage.getItem("blitz_token");
    if (savedToken) {
      api
        .getMe(savedToken)
        .then((res) => setCurrentUser(res.user))
        .catch(() => localStorage.removeItem("blitz_token"));
    } else if (sessionStorage.getItem("blitz_guest")) {
      setCurrentUser({ id: 0, name: "Builder Guest", email: "" });
    }
  }, []);

  const handleEnterFlow = (targetAfterAuth = "upload") => {
    setPostAuthTab(targetAfterAuth);
    if (!currentUser) {
      setActiveTab("auth");
      return;
    }
    setActiveTab(targetAfterAuth);
  };

  const openDeskForFounder = (founder) => {
    setSelectedFounder(founder);
    setPostAuthTab("desk");
    if (!currentUser) {
      setActiveTab("auth");
    } else {
      setActiveTab("desk");
    }
  };

  const handleLogout = async () => {
    const token = localStorage.getItem("blitz_token");
    if (token) {
      await api.logout(token).catch(() => {});
    }
    localStorage.removeItem("blitz_token");
    localStorage.removeItem("blitz_guest");
    sessionStorage.removeItem("blitz_guest");
    setCurrentUser(null);
    setPostAuthTab("upload");
    setActiveTab("auth");
  };

  if (activeTab === "landing") {
    return (
      <LandingPage
        startupCount={founders.length || 20}
        founders={founders}
        onEnterApp={() => handleEnterFlow("upload")}
        onQuickExplore={() => handleEnterFlow("desk")}
        onDraftFounder={openDeskForFounder}
      />
    );
  }

  if (activeTab === "auth") {
    return (
      <AuthPage
        onBackToLanding={() => setActiveTab("landing")}
        onAuthSuccess={(user, isNewOrGuest) => {
          setCurrentUser(user);
          refreshAll();
          setActiveTab(isNewOrGuest ? "upload" : postAuthTab);
        }}
      />
    );
  }

  if (activeTab === "upload") {
    return (
      <ResumeUploadPage
        user={currentUser}
        onUploadComplete={(updatedProfile) => {
          setProfile(updatedProfile);
          refreshAll();
          setActiveTab("onboarding");
        }}
        onSkipToWorkspace={() => setActiveTab("desk")}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-zinc-50 text-zinc-950 flex flex-col">
      {/* Top Crisp White Header */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between px-6 py-3">
          <button
            type="button"
            onClick={() => setActiveTab("landing")}
            className="flex items-center gap-2.5 text-left transition hover:opacity-80"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white font-mono text-xs font-bold">
              B
            </span>
            <span className="font-mono text-xs font-semibold tracking-widest text-zinc-950">
              BLITZ
            </span>
          </button>

          <nav className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-zinc-950 shadow-sm"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  <span className="font-mono text-[10px] text-zinc-400">{tab.num}</span>
                  <span>{tab.label}</span>
                  {tab.id === "tracker" && outreachRecords.length > 0 && (
                    <span className="rounded-full bg-blue-600 px-1.5 py-0.2 font-mono text-[10px] text-white">
                      {outreachRecords.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className="hidden sm:inline-flex rounded-lg border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-700 hover:bg-zinc-50"
            >
              Re-upload CV
            </button>
            <span className="hidden lg:inline font-mono text-[11px] text-zinc-500">
              {currentUser?.name || health?.database}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-950"
            >
              <LogOut className="h-3 w-3" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Halftone Landmark Banner Strip */}
      <div className="relative w-full overflow-hidden border-b border-zinc-200 bg-white">
        <img
          src="/art/plate-needle.webp"
          alt="Halftone tower banner"
          className="absolute inset-0 h-full w-full object-cover object-right opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.88) 52%, rgba(255,255,255,0.18) 100%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-6 py-5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-blue-600">
            {activeTab === "onboarding" && "Step 01 · Candidate Signal Extraction"}
            {activeTab === "desk" && "Step 02 · Master–Detail Founder Correspondence Desk"}
            {activeTab === "tracker" && "Step 03 · Outreach & Test Delivery Ledger"}
          </p>
          <h1 className="mt-0.5 font-serif text-2xl text-zinc-950">
            {activeTab === "onboarding" && "Candidate Background & Proof of Work"}
            {activeTab === "desk" && "Ranked Founders & Grounded Email Studio"}
            {activeTab === "tracker" && "Correspondence Pipeline & Audit Log"}
          </h1>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        {activeTab === "onboarding" && (
          <Onboarding
            profile={profile}
            onProfileUpdated={(updated) => {
              setProfile(updated);
              refreshAll();
            }}
            onProceed={() => setActiveTab("desk")}
          />
        )}

        {activeTab === "desk" && (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5">
              <Discover
                founders={founders}
                loading={loadingFounders}
                selectedFounderId={selectedFounder?.id}
                onSelectFounder={(f) => setSelectedFounder(f)}
              />
            </div>

            <div className="lg:col-span-7">
              <OutreachStudio
                founders={founders}
                selectedFounder={selectedFounder}
                profile={profile}
                onSelectFounder={(f) => setSelectedFounder(f)}
                onSentSuccess={refreshAll}
              />
            </div>
          </div>
        )}

        {activeTab === "tracker" && (
          <Tracker
            records={outreachRecords}
            outboxLogs={outboxLogs}
            onRefresh={refreshAll}
          />
        )}
      </main>
    </div>
  );
}
