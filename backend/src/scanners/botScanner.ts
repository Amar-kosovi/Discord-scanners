import { Guild, PermissionFlagsBits } from "discord.js";
import { Finding, ScannerResult, scoreFromFindings } from "./types";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export async function scanBotSecurity(guild: Guild): Promise<ScannerResult> {
  const findings: Finding[] = [];
  const members = await guild.members.fetch();
  const bots = [...members.values()].filter((m) => m.user.bot);

  for (const bot of bots) {
    const permissions = bot.permissions;
    const displayName = bot.user.username;

    if (permissions.has(PermissionFlagsBits.Administrator)) {
      findings.push({
        category: "BOT_SECURITY",
        severity: "CRITICAL",
        title: `${displayName} has Administrator`,
        description: `The bot "${displayName}" has full Administrator access. If its token is ever compromised, the entire server is at risk.`,
        recommendation: `Remove Administrator from ${displayName} and grant only the specific permissions it uses (check the bot's documentation for its required scope).`,
        targetId: bot.id,
        targetName: displayName,
      });
    } else {
      const dangerousFlags: Array<[bigint, string]> = [
        [PermissionFlagsBits.ManageGuild, "Manage Server"],
        [PermissionFlagsBits.ManageRoles, "Manage Roles"],
        [PermissionFlagsBits.ManageChannels, "Manage Channels"],
        [PermissionFlagsBits.BanMembers, "Ban Members"],
        [PermissionFlagsBits.ManageWebhooks, "Manage Webhooks"],
      ];
      const held = dangerousFlags.filter(([flag]) => permissions.has(flag)).map(([, label]) => label);

      if (held.length > 0) {
        findings.push({
          category: "BOT_SECURITY",
          severity: "HIGH",
          title: `${displayName} holds elevated permissions: ${held.join(", ")}`,
          description: `"${displayName}" does not have Administrator, but holds ${held.length} elevated permission${held.length === 1 ? "" : "s"} that could be abused if compromised.`,
          recommendation: `Verify ${displayName} actually needs [${held.join(", ")}]. Remove any it does not use.`,
          targetId: bot.id,
          targetName: displayName,
          metadata: { permissions: held },
        });
      }
    }

    if (!bot.user.avatar) {
      findings.push({
        category: "BOT_SECURITY",
        severity: "LOW",
        title: `${displayName} has no custom avatar`,
        description: `"${displayName}" is using the default Discord avatar, which can be a weak signal of a hastily configured or abandoned bot.`,
        recommendation: "Confirm this bot is still actively maintained by its developer, or remove it if unused.",
        targetId: bot.id,
        targetName: displayName,
      });
    }

    const joinedAt = bot.joinedAt;
    if (joinedAt && Date.now() - joinedAt.getTime() > NINETY_DAYS_MS) {
      const presence = bot.presence?.status ?? "offline";
      if (presence === "offline") {
        findings.push({
          category: "BOT_SECURITY",
          severity: "MEDIUM",
          title: `${displayName} appears inactive`,
          description: `"${displayName}" joined over 90 days ago and currently shows as offline. Inactive bots with standing permissions are unnecessary attack surface.`,
          recommendation: `Kick ${displayName} if it is no longer in use, or confirm with its owner that it is still maintained.`,
          targetId: bot.id,
          targetName: displayName,
        });
      }
    }
  }

  if (bots.length === 0) {
    findings.push({
      category: "BOT_SECURITY",
      severity: "INFO",
      title: "No bots detected",
      description: "This server currently has no bot accounts. Nothing to flag here.",
      recommendation: "No action needed.",
    });
  }

  return {
    category: "BOT_SECURITY",
    findings,
    categoryScore: scoreFromFindings(findings),
  };
}
