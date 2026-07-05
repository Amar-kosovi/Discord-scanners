import { Router } from "express";
import { env, isProd } from "../config/env";
import { prisma } from "../lib/prisma";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../lib/jwt";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { discordClient } from "../discord/client";

const router = Router();

const OAUTH_SCOPES = ["identify", "guilds"].join(" ");

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  path: "/",
};

router.get("/discord", (req, res) => {
  const params = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: env.DISCORD_REDIRECT_URI,
    response_type: "code",
    scope: OAUTH_SCOPES,
    prompt: "consent",
  });
  res.redirect(`https://discord.com/api/oauth2/authorize?${params.toString()}`);
});

router.get(
  "/discord/callback",
  asyncHandler(async (req, res) => {
    const code = req.query.code as string | undefined;
    if (!code) throw new AppError("Missing OAuth code from Discord", 400);

    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        client_secret: env.DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code,
        redirect_uri: env.DISCORD_REDIRECT_URI,
      }),
    });

    if (!tokenRes.ok) {
      throw new AppError("Discord rejected the OAuth code. Try logging in again.", 401);
    }

    const tokenData = (await tokenRes.json()) as { access_token: string };

    const [userRes, guildsRes] = await Promise.all([
      fetch("https://discord.com/api/users/@me", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }),
      fetch("https://discord.com/api/users/@me/guilds", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }),
    ]);

    const discordUser = (await userRes.json()) as {
      id: string;
      username: string;
      discriminator: string;
      avatar: string | null;
      email?: string;
    };

    const userGuilds = (await guildsRes.json()) as Array<{
      id: string;
      name: string;
      icon: string | null;
      permissions: string;
    }>;

    const user = await prisma.user.upsert({
      where: { discordId: discordUser.id },
      update: {
        username: discordUser.username,
        discriminator: discordUser.discriminator,
        avatar: discordUser.avatar,
        email: discordUser.email,
      },
      create: {
        discordId: discordUser.id,
        username: discordUser.username,
        discriminator: discordUser.discriminator,
        avatar: discordUser.avatar,
        email: discordUser.email,
      },
    });

    // Cache which of the user's guilds have Administrator, and whether the bot is present.
    const botGuildIds = new Set(discordClient.guilds.cache.map((g) => g.id));

    await Promise.all(
      userGuilds.map((g) => {
        const isAdmin = (BigInt(g.permissions) & BigInt(0x8)) === BigInt(0x8); // ADMINISTRATOR bit
        return prisma.userServer.upsert({
          where: { userId_guildId: { userId: user.id, guildId: g.id } },
          update: { name: g.name, icon: g.icon, isAdmin, botInGuild: botGuildIds.has(g.id) },
          create: {
            userId: user.id,
            guildId: g.id,
            name: g.name,
            icon: g.icon,
            isAdmin,
            botInGuild: botGuildIds.has(g.id),
          },
        });
      })
    );

    const accessToken = signAccessToken({ userId: user.id, discordId: user.discordId });
    const refreshToken = signRefreshToken({ userId: user.id, discordId: user.discordId });

    await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

    res
      .cookie("access_token", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 })
      .cookie("refresh_token", refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 })
      .redirect(`${env.FRONTEND_URL}/dashboard`);
  })
);

router.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.refresh_token;
    if (!token) throw new AppError("No refresh token present", 401);

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new AppError("Refresh token expired or invalid, please log in again", 401);
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.refreshToken !== token) {
      throw new AppError("Refresh token no longer valid, please log in again", 401);
    }

    const accessToken = signAccessToken({ userId: user.id, discordId: user.discordId });
    res.cookie("access_token", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.json({ ok: true });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) throw new AppError("User not found", 404);
    res.json({
      id: user.id,
      discordId: user.discordId,
      username: user.username,
      avatar: user.avatar,
    });
  })
);

router.post("/logout", requireAuth, async (req: AuthedRequest, res) => {
  await prisma.user.update({ where: { id: req.user!.userId }, data: { refreshToken: null } });
  res.clearCookie("access_token", cookieOptions).clearCookie("refresh_token", cookieOptions).json({ ok: true });
});

export default router;
