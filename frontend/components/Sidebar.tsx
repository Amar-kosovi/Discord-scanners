"use client";

import { Radar, LayoutGrid, ShieldAlert, History, Settings, LogOut } from "lucide-react";
import { CurrentUser } from "@/lib/types";
import { api } from "@/lib/api";

const NAV_ITEMS = [
  { label: "Overview", icon: LayoutGrid, active: true },
  { label: "Alerts", icon: ShieldAlert, active: false },
  { label: "History", icon: History, active: false },
  { label: "Settings", icon: Settings, active: false },
];

export function Sidebar({ user }: { user: CurrentUser | null }) {
  return (
    <aside className="flex h-screen w-60 flex-col border-r border-console-border bg-console-panel">
      <div className="flex items-center gap-2 border-b border-console-border px-5 py-5">
        <Radar className="h-5 w-5 text-signal-amber" strokeWidth={2.5} />
        <span className="font-mono text-sm font-bold tracking-widest text-console-text">SENTINEL</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.label}
            className={`flex w-full items-center gap-3 rounded px-3 py-2 text-left text-sm transition-colors ${
              item.active
                ? "bg-console-panelAlt text-console-text"
                : "text-console-muted hover:bg-console-panelAlt/60 hover:text-console-text"
            }`}
          >
            <item.icon className="h-4 w-4" strokeWidth={2} />
            {item.label}
          </button>
        ))}
      </nav>

      {user && (
        <div className="border-t border-console-border px-4 py-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-console-panelAlt font-mono text-xs text-console-muted">
              {user.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm text-console-text">{user.username}</p>
              <p className="text-xs text-console-muted">Operator</p>
            </div>
          </div>
          <button
            onClick={() => api.logout().then(() => (window.location.href = "/"))}
            className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-xs text-console-muted hover:bg-console-panelAlt/60 hover:text-severity-critical"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      )}
    </aside>
  );
}
