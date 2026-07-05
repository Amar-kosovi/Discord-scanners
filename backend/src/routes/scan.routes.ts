import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { asyncHandler, AppError } from "../middleware/errorHandler";
import { runScan } from "../scanners/runScan";
import { scanRateLimiter } from "../middleware/rateLimiter";

const router = Router();

const triggerScanSchema = z.object({
  guildId: z.string().min(1),
  mode: z.enum(["QUICK", "FULL", "DEEP"]).default("FULL"),
});

async function assertAdminAccess(userId: string, guildId: string) {
  const server = await prisma.userServer.findUnique({
    where: { userId_guildId: { userId, guildId } },
  });
  if (!server || !server.isAdmin) {
    throw new AppError("You do not have admin access to this server.", 403);
  }
  if (!server.botInGuild) {
    throw new AppError("The scanner bot is not in this server yet. Invite it before scanning.", 400);
  }
}

// POST /api/scan - trigger a new scan (synchronous for MVP; queue-backed in a future pass)
router.post(
  "/",
  requireAuth,
  scanRateLimiter,
  asyncHandler(async (req: AuthedRequest, res) => {
    const { guildId, mode } = triggerScanSchema.parse(req.body);
    await assertAdminAccess(req.user!.userId, guildId);

    const result = await runScan(req.user!.userId, guildId, mode);
    res.status(201).json(result);
  })
);

// GET /api/scan/:scanId - fetch a specific scan's full results
router.get(
  "/:scanId",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const scan = await prisma.scan.findUnique({
      where: { id: req.params.scanId },
      include: { findings: true },
    });
    if (!scan || scan.userId !== req.user!.userId) {
      throw new AppError("Scan not found", 404);
    }
    res.json(scan);
  })
);

// GET /api/scan/history/:guildId - scan history for a server
router.get(
  "/history/:guildId",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertAdminAccess(req.user!.userId, req.params.guildId);
    const scans = await prisma.scan.findMany({
      where: { guildId: req.params.guildId, userId: req.user!.userId },
      orderBy: { startedAt: "desc" },
      take: 20,
      select: {
        id: true,
        mode: true,
        status: true,
        overallScore: true,
        startedAt: true,
        completedAt: true,
      },
    });
    res.json(scans);
  })
);

// GET /api/scan/security-score/:guildId - latest score breakdown for a server
router.get(
  "/security-score/:guildId",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    await assertAdminAccess(req.user!.userId, req.params.guildId);
    const latest = await prisma.scan.findFirst({
      where: { guildId: req.params.guildId, userId: req.user!.userId, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
    });

    if (!latest) {
      return res.json({ overallScore: null, scoreBreakdown: null, message: "No completed scans yet." });
    }

    res.json({ overallScore: latest.overallScore, scoreBreakdown: latest.scoreBreakdown });
  })
);

export default router;
