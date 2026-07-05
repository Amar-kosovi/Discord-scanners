import { Guild, PermissionFlagsBits, Role } from "discord.js";
import { Finding, ScannerResult, scoreFromFindings, Severity } from "./types";

interface DangerousPermissionRule {
  flag: bigint;
  label: string;
  severity: Severity;
  recommendation: string;
}

// Ordered roughly by blast radius if the role is compromised or misused.
const DANGEROUS_PERMISSIONS: DangerousPermissionRule[] = [
  {
    flag: PermissionFlagsBits.Administrator,
    label: "Administrator",
    severity: "CRITICAL",
    recommendation:
      "Remove Administrator and grant only the specific permissions the role actually needs. Administrator bypasses every channel override.",
  },
  {
    flag: PermissionFlagsBits.ManageGuild,
    label: "Manage Server",
    severity: "HIGH",
    recommendation: "Restrict Manage Server to trusted owner/co-owner roles only.",
  },
  {
    flag: PermissionFlagsBits.ManageRoles,
    label: "Manage Roles",
    severity: "HIGH",
    recommendation: "Limit Manage Roles to senior staff; a compromised account with this permission can self-escalate.",
  },
  {
    flag: PermissionFlagsBits.ManageChannels,
    label: "Manage Channels",
    severity: "MEDIUM",
    recommendation: "Limit Manage Channels to staff who moderate server structure.",
  },
  {
    flag: PermissionFlagsBits.ManageWebhooks,
    label: "Manage Webhooks",
    severity: "HIGH",
    recommendation: "Webhooks can post as the server; restrict this to trusted integrations staff.",
  },
  {
    flag: PermissionFlagsBits.MentionEveryone,
    label: "Mention Everyone",
    severity: "MEDIUM",
    recommendation: "Reserve @everyone/@here pings for announcement or moderator roles to prevent notification spam.",
  },
  {
    flag: PermissionFlagsBits.KickMembers,
    label: "Kick Members",
    severity: "MEDIUM",
    recommendation: "Limit kick permission to vetted moderators with logging in place.",
  },
  {
    flag: PermissionFlagsBits.BanMembers,
    label: "Ban Members",
    severity: "HIGH",
    recommendation: "Limit ban permission to senior moderators; consider requiring a second approver for mass bans.",
  },
  {
    flag: PermissionFlagsBits.ModerateMembers,
    label: "Moderate Members (Timeout)",
    severity: "MEDIUM",
    recommendation: "Fine for active moderators; audit which roles hold this to avoid over-provisioning.",
  },
  {
    flag: PermissionFlagsBits.ManageNicknames,
    label: "Manage Nicknames",
    severity: "LOW",
    recommendation: "Low risk, but review if granted broadly to non-staff roles.",
  },
  {
    flag: PermissionFlagsBits.ManageEmojisAndStickers,
    label: "Manage Emojis and Stickers",
    severity: "LOW",
    recommendation: "Low risk. Restrict if the server has had emoji/sticker abuse issues.",
  },
  {
    flag: PermissionFlagsBits.ManageEvents,
    label: "Manage Events",
    severity: "LOW",
    recommendation: "Low risk; restrict to community/events staff.",
  },
  {
    flag: PermissionFlagsBits.ManageThreads,
    label: "Manage Threads",
    severity: "LOW",
    recommendation: "Low risk; fine for active moderators.",
  },
  {
    flag: PermissionFlagsBits.ViewAuditLog,
    label: "View Audit Log",
    severity: "MEDIUM",
    recommendation: "Audit log visibility should be limited to staff who need to investigate incidents, to avoid leaking moderation actions.",
  },
];

export async function scanRolePermissions(guild: Guild): Promise<ScannerResult> {
  const findings: Finding[] = [];
  const roles = [...guild.roles.cache.values()];
  const everyoneRole = guild.roles.everyone;

  for (const role of roles) {
    // Skip managed roles (bot-integration roles) for permission audits; they're covered by the bot scanner.
    if (role.managed) continue;

    for (const rule of DANGEROUS_PERMISSIONS) {
      if (role.permissions.has(rule.flag)) {
        const isEveryone = role.id === everyoneRole.id;
        const severity: Severity = isEveryone ? escalateForEveryone(rule.severity) : rule.severity;

        findings.push({
          category: "ROLE_PERMISSIONS",
          severity,
          title: `${isEveryone ? "@everyone" : role.name} has "${rule.label}"`,
          description: isEveryone
            ? `The default @everyone role grants "${rule.label}" to every member, including new joins. This is one of the most common raid vectors.`
            : `The role "${role.name}" (held by ${role.members.size} member${role.members.size === 1 ? "" : "s"}) has the "${rule.label}" permission.`,
          recommendation: rule.recommendation,
          targetId: role.id,
          targetName: role.name,
          metadata: { memberCount: role.members.size, isEveryone },
        });
      }
    }

    checkPermissionOverlap(role, findings);
  }

  return {
    category: "ROLE_PERMISSIONS",
    findings,
    categoryScore: scoreFromFindings(findings),
  };
}

function escalateForEveryone(base: Severity): Severity {
  if (base === "LOW" || base === "MEDIUM") return "HIGH";
  return "CRITICAL";
}

/**
 * Flags roles held by an unusually large share of the server that also carry
 * elevated permissions - a common sign of over-provisioned "member" roles.
 */
function checkPermissionOverlap(role: Role, findings: Finding[]) {
  const guild = role.guild;
  const memberShare = guild.memberCount > 0 ? role.members.size / guild.memberCount : 0;
  const hasElevated =
    role.permissions.has(PermissionFlagsBits.BanMembers) ||
    role.permissions.has(PermissionFlagsBits.KickMembers) ||
    role.permissions.has(PermissionFlagsBits.ManageRoles);

  if (memberShare > 0.5 && hasElevated && role.id !== guild.roles.everyone.id) {
    findings.push({
      category: "ROLE_PERMISSIONS",
      severity: "HIGH",
      title: `"${role.name}" is held by over half the server and grants moderation power`,
      description: `${Math.round(memberShare * 100)}% of members hold "${role.name}", which includes ban, kick, or role-management permissions. This is a common sign of role misconfiguration.`,
      recommendation: "Split this role: keep the broad membership role permission-free, and move moderation permissions to a smaller dedicated staff role.",
      targetId: role.id,
      targetName: role.name,
      metadata: { memberSharePercent: Math.round(memberShare * 100) },
    });
  }
}
