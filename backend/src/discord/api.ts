import { Guild, PermissionsBitField, Role } from "discord.js";
import { discordClient } from "./client";
import { AppError } from "../middleware/errorHandler";

/**
 * Fetches a guild the bot is a member of, with roles/channels/members cached.
 * Throws a 404 AppError if the bot is not present in the guild.
 */
export async function fetchGuildFull(guildId: string): Promise<Guild> {
  const guild = discordClient.guilds.cache.get(guildId) ?? (await discordClient.guilds.fetch(guildId).catch(() => null));

  if (!guild) {
    throw new AppError("Bot is not present in this server, or the server ID is invalid.", 404);
  }

  await guild.roles.fetch();
  await guild.channels.fetch();
  await guild.members.fetch();

  return guild;
}

export function getBotRoles(guild: Guild): Role[] {
  return [...guild.roles.cache.values()].filter((r) => r.id !== guild.id);
}

export interface GuildMemberSummary {
  id: string;
  username: string;
  isBot: boolean;
  joinedAt: Date | null;
  roles: string[];
  permissions: PermissionsBitField;
}

export async function getGuildMembers(guild: Guild): Promise<GuildMemberSummary[]> {
  const members = await guild.members.fetch();
  return [...members.values()].map((m) => ({
    id: m.id,
    username: m.user.username,
    isBot: m.user.bot,
    joinedAt: m.joinedAt,
    roles: [...m.roles.cache.keys()],
    permissions: m.permissions,
  }));
}

export async function getGuildWebhooks(guild: Guild) {
  try {
    const webhooks = await guild.fetchWebhooks();
    return [...webhooks.values()];
  } catch (err) {
    // Missing "Manage Webhooks" permission on the bot's role.
    return [];
  }
}

export interface AuditLogSummary {
  actionType: number;
  executorId: string | null;
  targetId: string | null;
  createdAt: Date;
  reason: string | null;
}

export async function getRecentAuditLog(guild: Guild, limit = 50): Promise<AuditLogSummary[]> {
  try {
    const logs = await guild.fetchAuditLogs({ limit });
    return [...logs.entries.values()].map((entry) => ({
      actionType: entry.actionType as unknown as number,
      executorId: entry.executorId,
      targetId: entry.targetId,
      createdAt: entry.createdAt,
      reason: entry.reason,
    }));
  } catch {
    // Missing "View Audit Log" permission on the bot's role.
    return [];
  }
}

export async function getAutoModRules(guild: Guild) {
  try {
    return await guild.autoModerationRules.fetch();
  } catch {
    return new Map();
  }
}
