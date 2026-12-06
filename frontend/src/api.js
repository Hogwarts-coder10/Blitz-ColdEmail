const API_BASE = "/api";

function extractErrorMessage(data, fallback) {
  const raw = data?.error?.message ?? data?.detail ?? data?.message;
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === "string" ? item : item?.msg || JSON.stringify(item)))
      .join(" · ");
  }
  if (raw && typeof raw === "object") {
    return raw.message || raw.msg || JSON.stringify(raw);
  }
  return fallback;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, `Request failed (${res.status})`));
  }
  return data;
}

export const api = {
  health: () => request("/health"),
  getProfile: () => request("/profile"),
  updateProfile: (payload) =>
    request("/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  parseText: (payload) =>
    request("/profile/parse-text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  parsePdf: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request("/profile/parse-pdf", {
      method: "POST",
      body: form,
    });
  },
  getFounders: () => request("/founders"),
  getFounder: (id) => request(`/founders/${id}`),
  generateDraft: (founderId, regenerate = false) =>
    request(`/outreach/draft/${founderId}?regenerate=${regenerate}`, {
      method: "POST",
    }),
  sendOutreach: (payload) =>
    request("/outreach/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  listOutreach: () => request("/outreach"),
  patchOutreach: (founderId, payload) =>
    request(`/outreach/${founderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  simulateReply: (founderId) =>
    request(`/outreach/${founderId}/simulate-reply`, {
      method: "POST",
    }),
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  getMe: (token) =>
    request("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    }),
  logout: (token) =>
    request("/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),
  listOutbox: () => request("/outbox"),
};
