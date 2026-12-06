import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";

export default function Discover({
  founders,
  loading,
  selectedFounderId,
  onSelectFounder,
}) {
  const [query, setQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("ALL");

  const cities = useMemo(() => {
    const set = new Set(founders.map((f) => f.startup.city));
    return ["ALL", ...Array.from(set)];
  }, [founders]);

  const filtered = useMemo(() => {
    return founders.filter((f) => {
      const matchesCity = cityFilter === "ALL" || f.startup.city === cityFilter;
      if (!matchesCity) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        f.full_name.toLowerCase().includes(q) ||
        f.startup.name.toLowerCase().includes(q) ||
        f.startup.sector.toLowerCase().includes(q) ||
        f.startup.tech_stack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [founders, query, cityFilter]);

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="grid grid-cols-12 divide-x divide-zinc-200 border-b border-zinc-200 bg-zinc-50">
        <div className="relative col-span-8 flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter founder, startup, stack..."
            className="w-full bg-transparent py-3 pl-9 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none"
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="col-span-4 bg-zinc-50 px-3 py-3 font-mono text-xs text-zinc-700 focus:outline-none"
        >
          {cities.map((c) => (
            <option key={c} value={c}>
              {c === "ALL" ? "All Cities" : c}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="divide-y divide-zinc-100">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-20 animate-pulse bg-zinc-50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-zinc-500">No founders match filter.</div>
      ) : (
        <div className="divide-y divide-zinc-100 overflow-y-auto max-h-[calc(100vh-14rem)]">
          {filtered.map((f, index) => {
            const active = f.id === selectedFounderId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectFounder(f)}
                className={`w-full text-left px-5 py-4 transition flex items-start justify-between gap-3 ${
                  active
                    ? "bg-blue-50/80 border-l-4 border-l-blue-600"
                    : "bg-white hover:bg-zinc-50"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-zinc-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-base font-bold text-zinc-950 truncate">
                      {f.full_name}
                    </span>
                    {f.outreach_status && (
                      <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[9px] uppercase text-white">
                        {f.outreach_status}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-zinc-600 truncate">
                    {f.role} · <strong className="text-zinc-900">{f.startup.name}</strong> ·{" "}
                    {f.startup.city}
                  </p>

                  <p className="text-[11px] text-zinc-500 truncate">
                    {f.match_reasons?.[0] || f.startup.one_liner}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                    active
                      ? "bg-blue-600 text-white"
                      : "border border-zinc-200 bg-zinc-50 text-zinc-700"
                  }`}
                >
                  {f.match_score}%
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
