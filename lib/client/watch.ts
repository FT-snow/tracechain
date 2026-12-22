import type { TraceResponse } from "./trace";

export interface Watched {
  address: string;
  chain: string;
  since: number;
}

export interface CheckResult {
  risk: number | null;
  source: string;
  hops: number;
  exchange: string | null;
  lastChecked: number;
  failed?: boolean;
  /** transaction hashes of the last live route, kept while later checks fail or are simulated */
  route?: string[];
}

export interface WatchAlert {
  id: string;
  address: string;
  message: string;
  at: number;
}

export const WATCH_KEY = "tracechain_watch";
export const RESULTS_KEY = "tracechain_watch_results";
export const ALERTS_KEY = "tracechain_alerts";
export const NO_WATCHED: Watched[] = [];
export const NO_RESULTS: Record<string, CheckResult> = {};
export const NO_ALERTS: WatchAlert[] = [];

export const watchKey = (w: Pick<Watched, "address" | "chain">) => `${w.address}|${w.chain}`;

/** Compares live routes only: a simulated route is not evidence that money moved. */
export function nextResult(
  prev: CheckResult | undefined,
  t: TraceResponse,
  now: number
): { result: CheckResult; message: string | null } {
  const base = {
    risk: t.riskScore,
    source: t.source,
    hops: t.hops.length,
    exchange: t.exchangeMatch?.name ?? null,
    lastChecked: now,
  };
  if (t.source !== "live") return { result: { ...base, route: prev?.route }, message: null };
  const route = t.hops.map((h) => h.txHash);
  let message: string | null = null;
  if (prev?.route && prev.route.join() !== route.join()) {
    message = t.exchangeMatch
      ? `The route changed and now reaches ${t.exchangeMatch.name}.`
      : `The route changed: ${prev.route.length} hops before, ${route.length} now.`;
  }
  return { result: { ...base, route }, message };
}

