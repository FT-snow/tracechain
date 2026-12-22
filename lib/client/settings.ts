import { CHAIN_CODES, type ChainCode } from "@/lib/chains";

export const POLL_KEY = "tracechain_poll";
export const CHAINS_KEY = "tracechain_chains";
export const API_BASE_KEY = "tracechain_api_base";

export const DEFAULT_POLL_SECONDS = 60;
export const MIN_POLL_SECONDS = 30;
export const ALL_CHAINS_ON: Record<string, boolean> = { BTC: true, ETH: true, BSC: true, TRX: true };

export function validPoll(n: number): number {
  return Number.isFinite(n) && n >= MIN_POLL_SECONDS ? n : DEFAULT_POLL_SECONDS;
}

export function enabledChains(map: Record<string, boolean>): ChainCode[] {
  return CHAIN_CODES.filter((c) => map[c] !== false);
}
