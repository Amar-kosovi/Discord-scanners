export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";

export type Category =
  | "ROLE_PERMISSIONS"
  | "BOT_SECURITY"
  | "RAID_PROTECTION"
  | "CHANNEL_PERMISSIONS"
  | "WEBHOOKS"
  | "AUDIT_LOG"
  | "MODERATOR_AUDIT";

export interface Finding {
  category: Category;
  severity: Severity;
  title: string;
  description: string;
  recommendation: string;
  targetId?: string;
  targetName?: string;
  metadata?: Record<string, unknown>;
}

export interface ScannerResult {
  category: Category;
  findings: Finding[];
  /** 0-100, how "clean" this category is. Used by the score calculator. */
  categoryScore: number;
}

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  CRITICAL: 40,
  HIGH: 20,
  MEDIUM: 10,
  LOW: 4,
  INFO: 0,
};

/**
 * Turns a list of findings into a 0-100 category score by subtracting
 * weighted penalties per finding, floored at 0.
 */
export function scoreFromFindings(findings: Finding[]): number {
  const penalty = findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0);
  return Math.max(0, 100 - penalty);
}
