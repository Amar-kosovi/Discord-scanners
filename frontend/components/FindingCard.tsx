import { Finding, CATEGORY_LABELS } from "@/lib/types";
import { SeverityBadge } from "./SeverityBadge";

export function FindingCard({ finding, delayMs = 0 }: { finding: Finding; delayMs?: number }) {
  return (
    <div
      className="rise-in rounded-lg border border-console-border bg-console-panel p-4"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <SeverityBadge severity={finding.severity} />
        <span className="font-mono text-[11px] uppercase tracking-wider text-console-muted">
          {CATEGORY_LABELS[finding.category]}
        </span>
      </div>
      <h3 className="mb-1 text-sm font-semibold text-console-text">{finding.title}</h3>
      <p className="mb-3 text-sm leading-relaxed text-console-muted">{finding.description}</p>
      <div className="rounded border border-signal-cyan/20 bg-signal-cyan/5 px-3 py-2">
        <p className="text-xs font-medium text-signal-cyan">
          <span className="font-mono uppercase tracking-wide">Fix →</span> {finding.recommendation}
        </p>
      </div>
    </div>
  );
}
