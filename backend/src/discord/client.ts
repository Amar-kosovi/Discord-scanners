import { Client, GatewayIntentBits, Partials } from "discord.js";
import { env } from "../config/env";
import { logger } from "../lib/logger";

export const discordClient = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildWebhooks,
  ],
  partials: [Partials.GuildMember],
});

let readyPromise: Promise<void> | null = null;

export function connectDiscordBot(): Promise<void> {
  if (readyPromise) return readyPromise;

  readyPromise = new Promise((resolve, reject) => {
    discordClient.once("ready", () => {
      logger.info(`Discord bot connected as ${discordClient.user?.tag}`);
      resolve();
    });
    discordClient.once("error", (err) => {
      logger.error("Discord client error", { err });
      reject(err);
    });
    discordClient.login(env.DISCORD_BOT_TOKEN).catch(reject);
  });

  return readyPromise;
}
