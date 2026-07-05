import { CATEGORY_LABELS, Category } from "@/lib/types";

const COLOR_FOR_SCORE = (score: number) => {
  if (score >= 90) return "#3FD6C7";
  if (score >= 70) return "#F0B94A";
  if (score >= 40) return "#F0824A";
  return "#F0475E";
};

export function CategoryBar({ category, score }: { category: Category; score: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wide text-console-muted">
          {CATEGORY_LABELS[category]}
        </span>
        <span className="font-mono text-xs font-semibold" style={{ color: COLOR_FOR_SCORE(score) }}>
          {score}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-console-panelAlt">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${score}%`, backgroundColor: COLOR_FOR_SCORE(score) }}
        />
      </div>
    </div>
  );
}
