import type { CSSProperties } from "react";
import { cn, formatAmount, formatTime, shortenAddress } from "@/lib/utils";
import type { TraceHop } from "@/lib/client/trace";

/** The route as a line of stops: white until the money lands on an exchange, then red. */
export default function MoneyTrail({
  start,
  hops,
  exchange,
  live = false,
  upTo,
  startLabel = "Reported wallet",
  className,
}: {
  start: string;
  startLabel?: string;
  hops: TraceHop[];
  exchange?: string | null;
  live?: boolean;
  /** show only the first n hops */
  upTo?: number;
  className?: string;
}) {
  const shown = upTo === undefined ? hops : hops.slice(0, upTo);
  const stops = [
    { address: start, kind: "reported" as const, label: startLabel, at: null as number | null },
    ...shown.map((h, i) => {
      const last = i === hops.length - 1 && !!exchange;
      return {
        address: h.to,
        kind: last ? ("exchange" as const) : ("wallet" as const),
        label: last ? exchange! : `Wallet ${i + 1}`,
        at: h.timestamp as number | null,
      };
    }),
  ];

  return (
    <div className={cn("trail", className)}>
      <ol className="trail-row" style={{ "--stops": stops.length } as CSSProperties}>
        {stops.map((s, i) => (
          <li key={`${s.address}-${i}`} className="trail-stop">
            {i < stops.length - 1 && (
              <span className="trail-line" aria-hidden="true">
                <span className="trail-pulse" style={{ "--i": i } as CSSProperties} />
              </span>
            )}
            <span className="trail-dot block" data-kind={s.kind} aria-hidden="true" />
            <div className="trail-body min-w-0">
              <div
                className={cn(
                  "text-base font-medium leading-tight",
                  s.kind === "exchange" && "text-risk-hi"
                )}
              >
                {s.label}
              </div>
              <div className="mono mt-1 text-sm text-text-secondary" title={s.address}>
                {shortenAddress(s.address)}
              </div>
              {s.at !== null && (
                <div className="num mt-0.5 text-xs text-text-muted">{formatTime(s.at)}</div>
              )}
              {i < stops.length - 1 && (
                <div className="trail-amount num text-sm text-text-primary">
                  {formatAmount(shown[i].amount, shown[i].chain, live)}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
