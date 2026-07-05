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
  id: string;
  category: Category;
  severity: Severity;
  title: string;
  description: string;
  recommendation: string;
  targetId?: string | null;
  targetName?: string | null;
}

export interface ScoreBreakdown {
  overall: number;
  categories: Array<{ category: Category; score: number; weight: number }>;
  colorBand: "green" | "yellow" | "orange" | "red";
}

export interface Scan {
  id: string;
  guildId: string;
  guildName: string;
  mode: "QUICK" | "FULL" | "DEEP";
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  overallScore: number | null;
  scoreBreakdown: ScoreBreakdown | null;
  startedAt: string;
  completedAt: string | null;
  error: string | null;
  findings: Finding[];
}

export interface ServerSummary {
  guildId: string;
  name: string;
  icon: string | null;
  iconUrl: string | null;
  botInGuild: boolean;
}

export interface CurrentUser {
  id: string;
  discordId: string;
  username: string;
  avatar: string | null;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  ROLE_PERMISSIONS: "Role Permissions",
  BOT_SECURITY: "Bot Security",
  RAID_PROTECTION: "Raid Protection",
  CHANNEL_PERMISSIONS: "Channel Permissions",
  WEBHOOKS: "Webhooks",
  AUDIT_LOG: "Audit Log",
  MODERATOR_AUDIT: "Moderator Audit",
};
