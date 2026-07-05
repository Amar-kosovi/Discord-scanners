import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { asyncHandler, AppError } from "../middleware/errorHandler";

const router = Router();

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const servers = await prisma.userServer.findMany({
      where: { userId: req.user!.userId, isAdmin: true },
      orderBy: { name: "asc" },
    });

    res.json(
      servers.map((s: (typeof servers)[number]) => ({
        guildId: s.guildId,
        name: s.name,
        icon: s.icon,
        botInGuild: s.botInGuild,
        iconUrl: s.icon ? `https://cdn.discordapp.com/icons/${s.guildId}/${s.icon}.png` : null,
      }))
    );
  })
);

router.get(
  "/:guildId",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const server = await prisma.userServer.findUnique({
      where: { userId_guildId: { userId: req.user!.userId, guildId: req.params.guildId } },
    });

    if (!server || !server.isAdmin) {
      throw new AppError("Server not found, or you do not have admin access to it.", 404);
    }

    res.json(server);
  })
);

export default router;
