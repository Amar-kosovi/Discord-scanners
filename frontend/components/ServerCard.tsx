"use client";

import Image from "next/image";
import { ServerSummary } from "@/lib/types";
import { ShieldOff, ChevronRight } from "lucide-react";

export function ServerCard({ server, onSelect }: { server: ServerSummary; onSelect: (guildId: string) => void }) {
  return (
    <button
      onClick={() => onSelect(server.guildId)}
      disabled={!server.botInGuild}
      className="group flex w-full items-center gap-4 rounded-lg border border-console-border bg-console-panel p-4 text-left transition-colors hover:border-signal-amber/40 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-console-panelAlt font-mono text-sm text-console-muted">
        {server.iconUrl ? (
          <Image src={server.iconUrl} alt="" width={44} height={44} className="h-full w-full object-cover" />
        ) : (
          server.name.slice(0, 2).toUpperCase()
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-console-text">{server.name}</p>
        <p className="text-xs text-console-muted">
          {server.botInGuild ? "Sentinel is monitoring this server" : "Sentinel bot not invited"}
        </p>
      </div>
      {server.botInGuild ? (
        <ChevronRight className="h-4 w-4 shrink-0 text-console-muted group-hover:text-signal-amber" />
      ) : (
        <ShieldOff className="h-4 w-4 shrink-0 text-console-muted" />
      )}
    </button>
  );
}
