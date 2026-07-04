import { buildHttpError } from "./errorUtils";

const API_BASE = import.meta.env.VITE_API_URL;

export const authFetch = async (url, options = {}) => {
  const token = localStorage.getItem("token");

  const res = await fetch(API_BASE + url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(options.headers || {})
    }
  });

  if (!res.ok) {
    // ✅ NEW (#10): a 401 means the token is missing/invalid/expired.
    // Clear it and force a full reload to /login so every page gets
    // bounced consistently, instead of each one silently failing with
    // its own "failed to load" toast.
    if (res.status === 401) {
      localStorage.removeItem("token");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login?sessionExpired=true";
      }
    }
    throw await buildHttpError(res, `Request failed (${res.status})`);
  }

  const contentType = res.headers.get("content-type");
  if (!contentType || !contentType.includes("application/json")) {
    return null;
  }

  const data = await res.json();

  return data ?? [];
};