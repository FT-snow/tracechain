import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shortenAddress(addr: string, leading = 6, trailing = 4) {
  if (!addr) return "";
  if (addr.length <= leading + trailing + 3) return addr;
  return `${addr.slice(0, leading)}…${addr.slice(-trailing)}`;
}

const NATIVE: Record<string, string> = { BTC: "BTC", ETH: "ETH", BSC: "BNB", TRX: "TRX", TRON: "TRX" };

/**
 * The trace API does not say whether a live hop moved the native coin or a token,
 * so only Bitcoin amounts and generated ones can carry a definite unit.
 */
export function formatAmount(amount: number, chain: string, live: boolean) {
  const c = chain.toUpperCase();
  const n = amount.toLocaleString("en-IN", { maximumFractionDigits: amount >= 1000 ? 2 : 6 });
  const unit = NATIVE[c] ?? c;
  if (!live || c === "BTC") return `${n} ${unit}`;
  return c === "TRON" || c === "TRX" ? `${n} TRC-20 tokens` : `${n} ${unit} or tokens`;
}

export function formatTime(ts: number | string) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return "Time unknown";
  return (
    d.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}

export function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function riskColor(score: number) {
  if (score >= 70) return "var(--risk-hi)";
  if (score >= 40) return "var(--risk-med)";
  return "var(--risk-low)";
}

export function riskLabel(score: number) {
  if (score >= 70) return "HIGH";
  if (score >= 40) return "MEDIUM";
  return "LOW";
}
