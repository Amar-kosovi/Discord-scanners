"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { SecurityScoreGauge } from "@/components/SecurityScoreGauge";
import { CategoryBar } from "@/components/CategoryBar";
import { FindingCard } from "@/components/FindingCard";
import { ScanTrigger } from "@/components/ScanTrigger";
import { api, ApiError } from "@/lib/api";
import { CurrentUser, Scan, Severity } from "@/lib/types";
import { AlertTriangle, Loader2 } from "lucide-react";

const SEVERITY_ORDER: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

export default function ServerScanPage() {
  const params = useParams<{ serverId: string }>();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [scan, setScan] = useState<Scan | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<Severity | "ALL">("ALL");

  useEffect(() => {
    async function load() {
      try {
        const me = await api.getMe();
        setUser(me);
        const history = await api.getHistory(params.serverId);
        if (history.length > 0) {
          const latest = await api.getScan(history[0].id);
          setScan(latest);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load server data");
      }
    }
    load();
  }, [params.serverId, router]);

  async function handleScan(mode: "QUICK" | "FULL") {
    setIsScanning(true);
    setError(null);
    try {
      const result = await api.triggerScan(params.serverId, mode);
      setScan(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setIsScanning(false);
    }
  }

  const findings = scan?.findings ?? [];
  const filtered = activeFilter === "ALL" ? findings : findings.filter((f) => f.severity === activeFilter);
  const sorted = [...filtered].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
  );

  const counts = SEVERITY_ORDER.reduce<Record<Severity, number>>((acc, sev) => {
    acc[sev] = findings.filter((f) => f.severity === sev).length;
    return acc;
  }, {} as Record<Severity, number>);

  return (
    <div className="flex">
      <Sidebar user={user} />
      <main className="flex-1 px-8 py-8">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-mono text-xl font-bold text-console-text">
              {scan?.guildName ?? "Server scan"}
            </h1>
            <p className="mt-1 text-sm text-console-muted">
              {scan?.completedAt
                ? `Last scanned ${new Date(scan.completedAt).toLocaleString()}`
                : "No completed scan yet — run one to get a security score."}
            </p>
          </div>
          <ScanTrigger onScan={handleScan} isScanning={isScanning} />
        </header>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded border border-severity-critical/40 bg-severity-critical/10 px-4 py-3 text-sm text-severity-critical">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        {!scan && !error && (
          <div className="flex items-center gap-2 text-console-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        )}

        {scan && (
          <>
            <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="flex items-center justify-center rounded-lg border border-console-border bg-console-panel py-4 shadow-panel">
                <SecurityScoreGauge score={scan.overallScore} />
              </div>

              <div className="rounded-lg border border-console-border bg-console-panel p-5 shadow-panel">
                <h2 className="mb-4 font-mono text-xs uppercase tracking-widest text-console-muted">
                  Category breakdown
                </h2>
                <div className="space-y-4">
                  {scan.scoreBreakdown?.categories
                    .filter((c) => c.weight > 0)
                    .map((c) => (
                      <CategoryBar key={c.category} category={c.category} score={c.score} />
                    ))}
                </div>
              </div>

              <div className="rounded-lg border border-console-border bg-console-panel p-5 shadow-panel">
                <h2 className="mb-4 font-mono text-xs uppercase tracking-widest text-console-muted">
                  Findings by severity
                </h2>
                <div className="space-y-2">
                  {SEVERITY_ORDER.filter((s) => s !== "INFO").map((sev) => (
                    <button
                      key={sev}
                      onClick={() => setActiveFilter(activeFilter === sev ? "ALL" : sev)}
                      className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-sm transition-colors ${
                        activeFilter === sev ? "bg-console-panelAlt" : "hover:bg-console-panelAlt/60"
                      }`}
                    >
                      <span className="text-console-muted">{sev}</span>
                      <span className="font-mono font-semibold text-console-text">{counts[sev]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-mono text-sm font-semibold text-console-text">
                {activeFilter === "ALL" ? "All findings" : `${activeFilter} findings`} ({sorted.length})
              </h2>
              {activeFilter !== "ALL" && (
                <button
                  onClick={() => setActiveFilter("ALL")}
                  className="font-mono text-xs text-signal-cyan hover:underline"
                >
                  Clear filter
                </button>
              )}
            </div>

            <div className="space-y-3">
              {sorted.map((f, i) => (
                <FindingCard key={f.id} finding={f} delayMs={i * 40} />
              ))}
              {sorted.length === 0 && (
                <p className="text-sm text-console-muted">No findings in this category. Nice work.</p>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
