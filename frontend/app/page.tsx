"use client";

import { Radar, ShieldCheck, Bot, Siren } from "lucide-react";
import { api } from "@/lib/api";

const PILLARS = [
  { icon: ShieldCheck, label: "Role & permission audits" },
  { icon: Bot, label: "Bot risk scoring" },
  { icon: Siren, label: "Raid protection checks" },
];

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="flex items-center gap-2.5 mb-8">
        <Radar className="h-7 w-7 text-signal-amber" strokeWidth={2.5} />
        <span className="font-mono text-lg font-bold tracking-widest">SENTINEL</span>
      </div>

      <h1 className="max-w-xl text-balance text-center font-mono text-3xl font-bold leading-tight text-console-text sm:text-4xl">
        Find the misconfiguration <span className="text-signal-amber">before the raid does.</span>
      </h1>
      <p className="mt-4 max-w-md text-center text-sm leading-relaxed text-console-muted">
        Sentinel scans your Discord server's roles, bots, and raid defenses, then hands you a
        prioritized fix list — not just a score.
      </p>

      <div className="mt-8 flex gap-6">
        {PILLARS.map((p) => (
          <div key={p.label} className="flex flex-col items-center gap-2 text-console-muted">
            <p.icon className="h-5 w-5" />
            <span className="max-w-[100px] text-center text-xs">{p.label}</span>
          </div>
        ))}
      </div>

      <a
        href={api.loginUrl()}
        className="mt-10 flex items-center gap-2 rounded bg-signal-amber px-6 py-3 font-semibold text-console-bg transition-opacity hover:opacity-90"
      >
        Connect with Discord
      </a>

      <p className="mt-4 font-mono text-[11px] uppercase tracking-widest text-console-muted">
        Read-only access · Nothing is changed without your say
      </p>
    </main>
  );
}
