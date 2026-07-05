import { Severity } from "@/lib/types";

const STYLES: Record<Severity, string> = {
  CRITICAL: "bg-severity-critical/15 text-severity-critical border-severity-critical/40",
  HIGH: "bg-severity-high/15 text-severity-high border-severity-high/40",
  MEDIUM: "bg-severity-medium/15 text-severity-medium border-severity-medium/40",
  LOW: "bg-severity-low/15 text-severity-low border-severity-low/40",
  INFO: "bg-severity-info/15 text-severity-info border-severity-info/40",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${STYLES[severity]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {severity}
    </span>
  );
}
