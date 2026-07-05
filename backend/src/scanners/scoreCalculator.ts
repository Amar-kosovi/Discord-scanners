import { Category, ScannerResult } from "./types";

// Weights mirror the spec's breakdown, renormalized across the categories
// implemented in this MVP (Roles, Bots, Raid Protection). Channels and
// Webhooks scanners will slot into this same map when they ship.
const CATEGORY_WEIGHTS: Record<Category, number> = {
  ROLE_PERMISSIONS: 0.4,
  BOT_SECURITY: 0.3,
  RAID_PROTECTION: 0.3,
  CHANNEL_PERMISSIONS: 0,
  WEBHOOKS: 0,
  AUDIT_LOG: 0,
  MODERATOR_AUDIT: 0,
};

export interface ScoreBreakdown {
  overall: number;
  categories: Array<{ category: Category; score: number; weight: number }>;
  colorBand: "green" | "yellow" | "orange" | "red";
}

export function calculateOverallScore(results: ScannerResult[]): ScoreBreakdown {
  let weightedSum = 0;
  let weightTotal = 0;

  const categories = results.map((r) => {
    const weight = CATEGORY_WEIGHTS[r.category];
    weightedSum += r.categoryScore * weight;
    weightTotal += weight;
    return { category: r.category, score: r.categoryScore, weight };
  });

  const overall = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : 0;

  return {
    overall,
    categories,
    colorBand: colorBandFor(overall),
  };
}

function colorBandFor(score: number): ScoreBreakdown["colorBand"] {
  if (score >= 90) return "green";
  if (score >= 70) return "yellow";
  if (score >= 40) return "orange";
  return "red";
}
