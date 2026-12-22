import type { ChainCode } from "@/lib/chains";
import { readStored, writeStored } from "./storage";

export interface TraceHop {
  from: string;
  to: string;
  amount: number;
  chain: string;
  txHash: string;
  timestamp: number;
  hopNumber: number;
}

export interface TraceResponse {
  address: string;
  chain: string;
  source: "live" | "simulated";
  probes: string[];
  stoppedOn: string;
  hops: TraceHop[];
  exchangeMatch: { name: string; depositAddress: string; confidence: number } | null;
  mixerContact: boolean;
  riskScore: number;
  riskBreakdown: {
    hopCount: number;
    mixerContact: boolean;
    velocity: number;
    exchangeConfidence: number;
  };
  generatedAt: string;
}

export function apiHeaders(): Record<string, string> {
  const key = process.env.NEXT_PUBLIC_TRACECHAIN_API_KEY;
  return { "Content-Type": "application/json", ...(key ? { "x-api-key": key } : {}) };
}

export async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw new Error(data?.error ?? `The server answered with an error (${res.status}). Try again.`);
  return data as T;
}

export function fetchTrace(address: string, chain?: ChainCode | null, signal?: AbortSignal) {
  return postJson<TraceResponse>("/api/trace", { address, ...(chain ? { chain } : {}) }, signal);
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/** /api/report reads `victimAddress` and 0-100 percentages; /api/trace returns `address` and 0-1 ratios. */
export function reportPayload(t: TraceResponse, prevHash = "") {
  return {
    victimAddress: t.address,
    hops: t.hops,
    exchangeMatch: t.exchangeMatch
      ? { ...t.exchangeMatch, confidence: Math.round(t.exchangeMatch.confidence * 100) }
      : undefined,
    riskScore: t.riskScore,
    riskBreakdown: {
      hopCount: t.riskBreakdown.hopCount,
      mixerContact: t.mixerContact,
      velocity: Math.round(t.riskBreakdown.velocity * 100),
      exchangeConfidence: Math.round(t.riskBreakdown.exchangeConfidence * 100),
    },
    prevHash,
  };
}

/** Same field order as the server, so an untouched report gives the same digest. */
export async function contentHash(r: {
  address: string;
  hops: TraceHop[];
  riskScore: number;
  content: string;
  prevHash: string;
}): Promise<string> {
  const text = JSON.stringify({
    victimAddress: r.address,
    hops: r.hops,
    riskScore: r.riskScore,
    reportMd: r.content,
    prevHash: r.prevHash,
    generatedAt: null,
  });
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface HistoryEntry {
  address: string;
  chain: string;
  source: "live" | "simulated";
  hops: number;
  risk: number;
  exchange: string | null;
  depositAddress: string | null;
  at: number;
}

export const HISTORY_KEY = "tracechain_history";
export const NO_HISTORY: HistoryEntry[] = [];

export function remember(t: TraceResponse) {
  const entry: HistoryEntry = {
    address: t.address,
    chain: t.chain,
    source: t.source,
    hops: t.hops.length,
    risk: t.riskScore,
    exchange: t.exchangeMatch?.name ?? null,
    depositAddress: t.exchangeMatch?.depositAddress ?? null,
    at: Date.now(),
  };
  const rest = readStored(HISTORY_KEY, NO_HISTORY).filter(
    (h) => h.address !== t.address || h.chain !== t.chain
  );
  writeStored(HISTORY_KEY, [entry, ...rest].slice(0, 50));
}

export function stopReason(t: Pick<TraceResponse, "stoppedOn" | "hops">): string {
  switch (t.stoppedOn) {
    case "exchange":
      return "The money reached a listed exchange wallet.";
    case "max-depth":
      return `The trace stops after ${t.hops.length} hops. The money may have moved further.`;
    case "dead-end":
      return "The last wallet has no further outgoing transfers that the data source could show.";
    default:
      return "Simulated by the sandbox engine.";
  }
}
