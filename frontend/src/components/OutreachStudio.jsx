import React, { useEffect, useState } from "react";
import { RefreshCw, Send, ShieldAlert, CheckCircle2, ExternalLink, Eye, EyeOff } from "lucide-react";
import { api } from "../api";

export default function OutreachStudio({
  founders,
  selectedFounder,
  profile,
  onSentSuccess,
}) {
  const activeFounder = selectedFounder || founders[0] || null;
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [genMode, setGenMode] = useState("");
  const [testEmail, setTestEmail] = useState(profile?.email || "");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showSandboxPreview, setShowSandboxPreview] = useState(true);

  useEffect(() => {
    if (profile?.email && !testEmail) {
      setTestEmail(profile.email);
    }
  }, [profile]);

  const loadDraft = async (founder, regenerate = false) => {
    if (!founder) return;
    setLoading(true);
    setFeedback(null);
    try {
      const draft = await api.generateDraft(founder.id, regenerate);
      setSubject(draft.subject);
      setBody(draft.body);
      setGenMode(draft.generation_mode);
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeFounder) {
      loadDraft(activeFounder, false);
    }
  }, [activeFounder?.id]);

  const handleSendTest = async (e) => {
    e.preventDefault();
    if (!activeFounder) return;
    setSending(true);
    setFeedback(null);
    try {
      const res = await api.sendOutreach({
        founder_id: activeFounder.id,
        subject,
        body,
        test_recipient_email: testEmail,
      });
      setShowSandboxPreview(true);
      setFeedback({
        type: "success",
        text: `Test sent via ${res.delivery_mode} -> ${res.delivered_to} (${res.intended_founder_email} protected).`,
        deliveryMode: res.delivery_mode,
        deliveredTo: res.delivered_to,
        intendedFounderEmail: res.intended_founder_email,
        previewSubject: res.subject || subject,
        previewBody: res.body || body,
        etherealWeb: res.ethereal_web,
        etherealUser: res.ethereal_user,
        etherealPass: res.ethereal_pass,
      });
      onSentSuccess();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  };

  if (!activeFounder) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-xs text-zinc-500">
        Select a founder from the index.
      </div>
    );
  }

  const { startup } = activeFounder;

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm divide-y divide-zinc-200">
      {/* Top Dossier */}
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl font-bold text-zinc-950">{activeFounder.full_name}</h2>
              {activeFounder.linkedin_url && (
                <a
                  href={activeFounder.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 hover:border-zinc-300 hover:text-zinc-950"
                >
                  LinkedIn <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {activeFounder.role} at <strong className="text-zinc-800">{startup.name}</strong> ·{" "}
              {startup.stage} · {startup.city}
            </p>
          </div>

          <div className="text-right font-mono">
            <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {activeFounder.match_score}% Match
            </span>
            <p className="mt-1 text-[11px] text-emerald-700">
              {activeFounder.mx_provider} ({activeFounder.email_confidence}%)
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-zinc-600">{activeFounder.bio}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Shared Overlap & Hook
            </p>
            {activeFounder.match_reasons.map((r, i) => (
              <p key={i} className="text-xs text-zinc-700 leading-snug">
                • {r}
              </p>
            ))}
            <p className="text-xs text-zinc-600 pt-1">
              <span className="font-mono text-[10px] font-semibold text-blue-600">HOOK:</span>{" "}
              {activeFounder.public_hook}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Inferred Email Permutations
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeFounder.email_patterns.map((pat, i) => (
                <span
                  key={pat}
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] ${
                    i === 0
                      ? "bg-zinc-950 text-white font-semibold"
                      : "border border-zinc-200 bg-white text-zinc-600"
                  }`}
                >
                  {pat}
                </span>
              ))}
            </div>
            <p className="font-mono text-[10px] text-zinc-400 pt-1">
              Source: {startup.source_note}
            </p>
          </div>
        </div>
      </div>

      {/* Email Composer */}
      <form onSubmit={handleSendTest} className="p-6 space-y-4 bg-zinc-50/50">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Correspondence Composer · <strong className="text-zinc-800">{genMode || "loading"}</strong>
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadDraft(activeFounder, true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-[11px] text-zinc-700 shadow-sm hover:bg-zinc-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Regenerate
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm divide-y divide-zinc-200">
          <div className="flex items-center px-3.5 py-2.5 gap-3">
            <span className="font-mono text-[11px] uppercase text-zinc-400 w-16 shrink-0">
              Subject
            </span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-transparent text-sm font-medium text-zinc-950 focus:outline-none"
            />
          </div>

          <textarea
            rows={8}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full bg-transparent p-3.5 text-sm leading-relaxed text-zinc-800 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-zinc-50">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <span className="font-mono text-[10px] uppercase text-zinc-500 shrink-0">
                Test Inbox:
              </span>
              <input
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Enter test email or leave blank for sandbox"
                className="w-full bg-transparent font-mono text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none"
              />
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-700">
              <ShieldAlert className="h-3 w-3 text-amber-600" />
              {activeFounder.inferred_email} locked
            </span>
          </div>
        </div>

        {feedback && (
          <div
            className={`space-y-2.5 rounded-xl border px-3.5 py-3 font-mono text-xs ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{feedback.text}</span>
              </div>

              {feedback.deliveryMode === "local_sandbox" && (
                <button
                  type="button"
                  onClick={() => setShowSandboxPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-900 shadow-sm hover:bg-emerald-100/50"
                >
                  {showSandboxPreview ? (
                    <>
                      <EyeOff className="h-3 w-3" />
                      Hide Sandbox Email
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" />
                      Preview Sandbox Email
                    </>
                  )}
                </button>
              )}
            </div>

            {feedback.deliveryMode === "local_sandbox" && showSandboxPreview && (
              <div className="ml-6 rounded-lg border border-emerald-200 bg-white p-3.5 text-zinc-800 shadow-sm">
                <div className="space-y-1 border-b border-zinc-200 pb-2.5 text-[11px] text-zinc-600">
                  <div>
                    <strong className="text-zinc-900">Intended Target:</strong>{" "}
                    {feedback.intendedFounderEmail}
                  </div>
                  <div>
                    <strong className="text-zinc-900">Sandbox Recipient:</strong>{" "}
                    {feedback.deliveredTo}
                  </div>
                  <div>
                    <strong className="text-zinc-900">Subject:</strong> [BLITZ TEST -&gt;{" "}
                    {feedback.intendedFounderEmail}] {feedback.previewSubject}
                  </div>
                </div>
                <pre className="mt-2.5 whitespace-pre-wrap font-sans text-sm leading-relaxed text-zinc-900">
                  {feedback.previewBody}
                </pre>
              </div>
            )}

            {feedback.etherealUser && (
              <div className="ml-6 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] text-zinc-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Sandbox Login: <strong>{feedback.etherealUser}</strong> · Pass:{" "}
                    <strong>{feedback.etherealPass}</strong>
                  </span>
                  <a
                    href={feedback.etherealWeb || "https://ethereal.email/login"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                  >
                    Open Ethereal Inbox <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending || loading}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? "Sending Safe Test..." : "Send Safe Test & Log"}
          </button>
        </div>
      </form>
    </div>
  );
}
