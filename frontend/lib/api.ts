import { CurrentUser, Scan, ServerSummary } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(body.error ?? "Request failed", res.status);
  }

  return res.json() as Promise<T>;
}

export const api = {
  loginUrl: () => `${API_BASE}/api/auth/discord`,
  getMe: () => request<CurrentUser>("/api/auth/me"),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  getServers: () => request<ServerSummary[]>("/api/servers"),
  triggerScan: (guildId: string, mode: "QUICK" | "FULL" | "DEEP" = "FULL") =>
    request<Scan>("/api/scan", { method: "POST", body: JSON.stringify({ guildId, mode }) }),
  getScan: (scanId: string) => request<Scan>(`/api/scan/${scanId}`),
  getHistory: (guildId: string) => request<Scan[]>(`/api/scan/history/${guildId}`),
  getSecurityScore: (guildId: string) =>
    request<{ overallScore: number | null; scoreBreakdown: Scan["scoreBreakdown"] }>(
      `/api/scan/security-score/${guildId}`
    ),
};

export { ApiError };
