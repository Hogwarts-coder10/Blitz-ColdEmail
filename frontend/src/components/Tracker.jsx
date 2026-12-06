import React, { useState } from "react";
import { MailCheck, Clock, MessageSquareReply, Inbox, Reply } from "lucide-react";
import { api } from "../api";

const STATUS_STYLES = {
  draft: "border-zinc-200 bg-zinc-50 text-zinc-700",
  sent: "border-blue-200 bg-blue-50 text-blue-700",
  follow_up: "border-amber-200 bg-amber-50 text-amber-800",
  replied: "border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold",
};

export default function Tracker({ records, outboxLogs, onRefresh }) {
  const [simulatingId, setSimulatingId] = useState(null);

  const handleStatusChange = async (founderId, status) => {
    await api.patchOutreach(founderId, { status });
    onRefresh();
  };

  const handleSimulateReply = async (founderId) => {
    setSimulatingId(founderId);
    try {
      await api.simulateReply(founderId);
      onRefresh();
    } finally {
      setSimulatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <MailCheck className="h-3.5 w-3.5 text-blue-600" />
            <span>Total Drafts & Outreach</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-zinc-950">{records.length}</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            <span>Safe Test Sends Logged</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-zinc-950">
            {records.filter((r) => r.status === "sent" || r.status === "replied").length}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <MessageSquareReply className="h-3.5 w-3.5 text-emerald-600" />
            <span>Replies Logged</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-zinc-950">
            {records.filter((r) => r.status === "replied").length}
          </p>
        </div>
      </div>

      <section className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="border-b border-zinc-200 bg-zinc-50 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-5 py-3.5">Founder & Startup</th>
              <th className="px-5 py-3.5">Subject Line</th>
              <th className="px-5 py-3.5">Delivery Route</th>
              <th className="px-5 py-3.5">Pipeline Status</th>
              <th className="px-5 py-3.5 text-right">Two-Way Sim</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {records.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-xs text-zinc-500">
                  No correspondence logged yet. Generate and test-send from the Founder Desk.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.founder_id} className="hover:bg-zinc-50/80 transition">
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-zinc-950">{r.founder_name}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {r.startup_name} · {r.inferred_email}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-zinc-700 max-w-xs truncate">{r.subject}</td>
                  <td className="px-5 py-4 font-mono text-[11px] text-zinc-500">
                    {r.sent_to_test_email || "Draft only"}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={r.status}
                      onChange={(e) => handleStatusChange(r.founder_id, e.target.value)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] uppercase focus:outline-none ${
                        STATUS_STYLES[r.status] || STATUS_STYLES.draft
                      }`}
                    >
                      <option value="draft">Draft</option>
                      <option value="sent">Sent (Test)</option>
                      <option value="follow_up">Follow-up Due</option>
                      <option value="replied">Replied</option>
                    </select>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {r.status !== "replied" ? (
                      <button
                        type="button"
                        disabled={simulatingId === r.founder_id}
                        onClick={() => handleSimulateReply(r.founder_id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-800 shadow-sm transition hover:border-blue-300 hover:text-blue-600 disabled:opacity-40"
                      >
                        <Reply className="h-3 w-3" />
                        {simulatingId === r.founder_id ? "Replying..." : "Simulate Reply"}
                      </button>
                    ) : (
                      <span className="font-mono text-[11px] text-emerald-700">Thread Active</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {outboxLogs.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
            <Inbox className="h-3.5 w-3.5 text-blue-600" />
            <span>Correspondence & Safe Outbox Audit Log</span>
          </h2>
          <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white shadow-sm">
            {outboxLogs.map((log) => {
              const isReply = log.delivery_mode === "simulated_founder_reply";
              return (
                <div
                  key={log.id}
                  className={`p-4 text-xs space-y-1.5 ${isReply ? "bg-emerald-50/40" : ""}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-500">
                    <span>
                      {isReply ? "Incoming Reply From: " : "Protected Target: "}
                      <strong className="text-zinc-900">{log.founder_name}</strong> (
                      {log.intended_founder_email})
                    </span>
                    <span className={isReply ? "text-emerald-700 font-semibold" : "text-blue-600"}>
                      {isReply
                        ? `Founder Reply · ${new Date(log.sent_at).toLocaleString()}`
                        : `Routed to ${log.delivered_to} · ${new Date(log.sent_at).toLocaleString()}`}
                    </span>
                  </div>
                  <p className="font-semibold text-zinc-900">{log.subject}</p>
                  {isReply && (
                    <p className="whitespace-pre-line rounded-lg border border-emerald-200 bg-white p-3 text-xs leading-relaxed text-zinc-700">
                      {log.body}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
