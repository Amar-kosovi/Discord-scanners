"use client";

import { useState } from "react";
import { Loader2, ScanLine } from "lucide-react";

const MODES = [
  { value: "QUICK", label: "Quick" },
  { value: "FULL", label: "Full" },
] as const;

export function ScanTrigger({
  onScan,
  isScanning,
}: {
  onScan: (mode: "QUICK" | "FULL") => void;
  isScanning: boolean;
}) {
  const [mode, setMode] = useState<"QUICK" | "FULL">("FULL");

  return (
    <div className="flex items-center gap-2">
      <div className="flex rounded border border-console-border bg-console-panelAlt p-0.5">
        {MODES.map((m) => (
          <button
            key={m.value}
            onClick={() => setMode(m.value)}
            className={`rounded px-2.5 py-1 font-mono text-xs transition-colors ${
              mode === m.value ? "bg-console-border text-console-text" : "text-console-muted"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <button
        onClick={() => onScan(mode)}
        disabled={isScanning}
        className="flex items-center gap-2 rounded bg-signal-amber px-4 py-2 text-sm font-semibold text-console-bg transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isScanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}
        {isScanning ? "Scanning…" : "Run scan"}
      </button>
    </div>
  );
}
