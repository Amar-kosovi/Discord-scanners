import { ChannelType, Guild, GuildVerificationLevel, GuildExplicitContentFilter } from "discord.js";
import { Finding, ScannerResult, scoreFromFindings } from "./types";
import { getAutoModRules } from "../discord/api";

export async function scanRaidProtection(guild: Guild): Promise<ScannerResult> {
  const findings: Finding[] = [];

  // --- Verification level ---
  if (guild.verificationLevel === GuildVerificationLevel.None || guild.verificationLevel === GuildVerificationLevel.Low) {
    findings.push({
      category: "RAID_PROTECTION",
      severity: guild.verificationLevel === GuildVerificationLevel.None ? "CRITICAL" : "HIGH",
      title: `Verification level is ${GuildVerificationLevel[guild.verificationLevel]}`,
      description:
        "A low verification level allows brand-new or unverified Discord accounts to join and post immediately, which is the most common raid entry point.",
      recommendation: "Raise verification level to Medium or High in Server Settings > Safety Setup.",
      metadata: { verificationLevel: guild.verificationLevel },
    });
  }

  // --- Explicit content filter ---
  if (guild.explicitContentFilter === GuildExplicitContentFilter.Disabled) {
    findings.push({
      category: "RAID_PROTECTION",
      severity: "MEDIUM",
      title: "Explicit media content filter is disabled",
      description: "Discord's built-in image content scanning is turned off, leaving the server exposed to raid accounts posting explicit media.",
      recommendation: "Enable content filtering for at least members without roles in Server Settings > Safety Setup.",
    });
  }

  // --- MFA requirement for moderation ---
  if (guild.mfaLevel === 0) {
    findings.push({
      category: "RAID_PROTECTION",
      severity: "MEDIUM",
      title: "Two-factor authentication is not required for moderators",
      description: "Without a 2FA requirement, a single compromised moderator account can be used to execute a raid (mass ban/kick, role changes).",
      recommendation: "Enable 'Require 2FA for moderator actions' in Server Settings > Safety Setup.",
    });
  }

  // --- AutoMod ---
  const autoModRules = await getAutoModRules(guild);
  const enabledRules = [...autoModRules.values()].filter((r) => r.enabled);
  if (enabledRules.length === 0) {
    findings.push({
      category: "RAID_PROTECTION",
      severity: "HIGH",
      title: "AutoMod has no enabled rules",
      description: "No AutoMod rules are active, so spam, mass mentions, and known raid phrases will not be automatically filtered.",
      recommendation: "Create at least one AutoMod rule blocking spam content and mass mentions (Server Settings > AutoMod).",
    });
  }

  // --- Slowmode / rate limiting on public text channels ---
  const publicTextChannels = guild.channels.cache.filter(
    (c) => c.type === ChannelType.GuildText && c.permissionsFor(guild.roles.everyone)?.has("SendMessages")
  );
  const noSlowmodeChannels = publicTextChannels.filter((c: any) => (c.rateLimitPerUser ?? 0) === 0);

  if (publicTextChannels.size > 0 && noSlowmodeChannels.size === publicTextChannels.size) {
    findings.push({
      category: "RAID_PROTECTION",
      severity: "LOW",
      title: "No slowmode configured on any public channel",
      description: `All ${publicTextChannels.size} publicly writable text channels have slowmode disabled, making rapid message-spam raids easier to execute.`,
      recommendation: "Set at least a short slowmode (e.g. 5-10s) on high-traffic public channels to blunt spam bursts.",
      metadata: { channelCount: publicTextChannels.size },
    });
  }

  // --- Member screening / community features ---
  if (!guild.features.includes("COMMUNITY")) {
    findings.push({
      category: "RAID_PROTECTION",
      severity: "LOW",
      title: "Community features are not enabled",
      description: "Enabling Community unlocks membership screening (rules gate) and additional safety features, such as default notification restrictions for new members.",
      recommendation: "Consider enabling Community mode in Server Settings if the server's size and purpose warrant it.",
    });
  }

  return {
    category: "RAID_PROTECTION",
    findings,
    categoryScore: scoreFromFindings(findings),
  };
}
