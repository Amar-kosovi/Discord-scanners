import { fetchGuildFull } from "../discord/api";
import { scanRolePermissions } from "./roleScanner";
import { scanBotSecurity } from "./botScanner";
import { scanRaidProtection } from "./raidScanner";
import { calculateOverallScore } from "./scoreCalculator";
import { ScannerResult } from "./types";
import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";

export type ScanMode = "QUICK" | "FULL" | "DEEP";

/**
 * QUICK  - role + bot scanners only (fast, no audit log calls)
 * FULL   - all currently implemented scanners
 * DEEP   - same as FULL for now; reserved for future modules that need
 *          heavier audit-log history and cross-referencing
 */
export async function runScan(userId: string, guildId: string, mode: ScanMode = "FULL") {
  const scan = await prisma.scan.create({
    data: { userId, guildId, guildName: guildId, status: "RUNNING", mode },
  });

  try {
    const guild = await fetchGuildFull(guildId);

    const results: ScannerResult[] = [];
    results.push(await scanRolePermissions(guild));
    results.push(await scanBotSecurity(guild));

    if (mode !== "QUICK") {
      results.push(await scanRaidProtection(guild));
    }

    const breakdown = calculateOverallScore(results);

    await prisma.scan.update({
      where: { id: scan.id },
      data: {
        guildName: guild.name,
        status: "COMPLETED",
        overallScore: breakdown.overall,
        scoreBreakdown: breakdown as any,
        completedAt: new Date(),
        findings: {
          create: results.flatMap((r) =>
            r.findings.map((f) => ({
              category: f.category,
              severity: f.severity,
              title: f.title,
              description: f.description,
              recommendation: f.recommendation,
              targetId: f.targetId,
              targetName: f.targetName,
              metadata: f.metadata as any,
            }))
          ),
        },
      },
    });

    logger.info(`Scan ${scan.id} completed for guild ${guildId} with score ${breakdown.overall}`);

    return prisma.scan.findUniqueOrThrow({
      where: { id: scan.id },
      include: { findings: true },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown scan error";
    await prisma.scan.update({
      where: { id: scan.id },
      data: { status: "FAILED", error: message, completedAt: new Date() },
    });
    logger.error(`Scan ${scan.id} failed for guild ${guildId}: ${message}`);
    throw err;
  }
}
