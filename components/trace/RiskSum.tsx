import { explainRisk } from "@/lib/risk";
import { riskColor, riskLabel } from "@/lib/utils";

/** The score as the addition the engine really did, so an officer can explain it. */
export default function RiskSum({
  score,
  ...input
}: { score: number } & Parameters<typeof explainRisk>[0]) {
  const { parts, total } = explainRisk(input);
  const max = Math.max(...parts.map((p) => p.points), 1);
  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="num text-3xl font-medium leading-none">{score}</span>
        <span className="text-sm text-text-secondary">
          of 99, {riskLabel(score).toLowerCase()} risk
        </span>
      </div>
      <dl className="mt-5 space-y-3.5">
        {parts.map((p) => (
          <div key={p.label}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <dt>
                {p.label} <span className="text-text-muted">{p.detail}</span>
              </dt>
              <dd className="num shrink-0">{p.points > 0 ? `+${p.points}` : "0"}</dd>
            </div>
            <div className="mt-1.5 h-1 rounded-full bg-surface-3" aria-hidden="true">
              <div
                className="h-full rounded-full"
                style={{ width: `${(p.points / max) * 100}%`, background: riskColor(score) }}
              />
            </div>
          </div>
        ))}
      </dl>
      {total !== score ? (
        <p className="mt-4 text-sm text-risk-med">
          These parts add up to {total}, not {score}. Treat the score as unexplained.
        </p>
      ) : (
        parts.reduce((s, p) => s + p.points, 0) > 99 && (
          <p className="mt-4 text-sm text-text-muted">The score is capped at 99.</p>
        )
      )}
    </div>
  );
}
