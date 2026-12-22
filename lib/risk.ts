export interface RiskPart {
  label: string;
  points: number;
  detail: string;
}

/**
 * Splits a score into the parts the engine added up. The weights mirror
 * app/api/trace/route.ts (live) and lib/chain/sandbox.ts (simulated);
 * tests/ui-lib.test.ts fails if they drift apart.
 */
export function explainRisk(t: {
  source: "live" | "simulated";
  hopCount: number;
  /** 0 to 1, or null when no exchange was matched */
  exchangeConfidence: number | null;
  mixerContact: boolean;
}): { parts: RiskPart[]; total: number } {
  const live = t.source === "live";
  const perHop = live ? 10 : 9;
  const matched = t.exchangeConfidence !== null;
  const parts: RiskPart[] = [
    { label: "Starting score", points: live ? 15 : 20, detail: "Added to every trace" },
    {
      label: "Hops",
      points: t.hopCount * perHop,
      detail: `${t.hopCount} × ${perHop} points`,
    },
    {
      label: "Exchange",
      points: matched
        ? live
          ? 35
          : Math.round((t.exchangeConfidence ?? 0) * 30)
        : live
          ? 12
          : 10,
      detail: matched ? "Money reached a listed exchange wallet" : "No listed exchange wallet reached",
    },
  ];
  if (!live)
    parts.push({
      label: "Mixer contact",
      points: t.mixerContact ? 18 : 0,
      detail: t.mixerContact ? "Set by the simulation" : "None in the simulation",
    });
  return { parts, total: Math.min(99, parts.reduce((s, p) => s + p.points, 0)) };
}
