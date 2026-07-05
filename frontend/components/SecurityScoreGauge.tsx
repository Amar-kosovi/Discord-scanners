"use client";

const COLOR_BY_BAND: Record<string, string> = {
  green: "#3FD6C7",
  yellow: "#F0B94A",
  orange: "#F0824A",
  red: "#F0475E",
};

function bandFor(score: number) {
  if (score >= 90) return "green";
  if (score >= 70) return "yellow";
  if (score >= 40) return "orange";
  return "red";
}

// Analog-meter style gauge: a 270-degree arc with tick marks, echoing an
// instrumentation readout rather than a generic progress ring.
export function SecurityScoreGauge({ score }: { score: number | null }) {
  const value = score ?? 0;
  const band = bandFor(value);
  const color = COLOR_BY_BAND[band];

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.75; // 270 degrees of the circle
  const arcLength = circumference * arcFraction;
  const filled = (value / 100) * arcLength;

  const ticks = Array.from({ length: 12 }, (_, i) => i);
  // Arc runs from 135deg to 405deg (135+270), i.e. bottom-left, over the top, to bottom-right.
  const START_ANGLE = 135;

  return (
    <div className="relative flex h-56 w-56 items-center justify-center">
      <svg viewBox="0 0 200 200" className="h-full w-full">
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="#232B3D"
          strokeWidth="10"
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={-((START_ANGLE / 360) * circumference)}
          strokeLinecap="round"
        />
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${filled} ${circumference}`}
          strokeDashoffset={-((START_ANGLE / 360) * circumference)}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.4s" }}
        />
        {ticks.map((i) => {
          const angle = START_ANGLE + (270 * i) / (ticks.length - 1);
          const rad = (angle * Math.PI) / 180;
          const x1 = 100 + 68 * Math.cos(rad);
          const y1 = 100 + 68 * Math.sin(rad);
          const x2 = 100 + 74 * Math.cos(rad);
          const y2 = 100 + 74 * Math.sin(rad);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#5B6478" strokeWidth="1.5" />;
        })}
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-mono text-5xl font-bold" style={{ color }}>
          {score ?? "—"}
        </span>
        <span className="mt-1 font-mono text-[11px] uppercase tracking-widest text-console-muted">
          {score === null ? "No scans yet" : "Security score"}
        </span>
      </div>
    </div>
  );
}
