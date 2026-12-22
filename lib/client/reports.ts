import type { TraceHop, TraceResponse } from "./trace";

export interface Report {
  id: string;
  address: string;
  content: string;
  createdAt: number;
  sha256Hash: string;
  contentHash: string;
  prevHash: string;
  datasetVersion: number;
  datasetSha: string;
  /** missing on reports saved before these facts were stored */
  chain?: string;
  source?: "live" | "simulated";
  hops?: TraceHop[];
  riskScore?: number;
  verify?: { verdict: string; detail: string; verifiedAt: number };
}

export const REPORTS_KEY = "tracechain_reports";
export const REPORT_CHAIN_KEY = "tracechain_reports_chain";
export const NO_REPORTS: Report[] = [];
export const NO_CHAIN: string[] = [];

/**
 * Two separate questions: is the saved text still what was hashed, and does the
 * route still trace the same. The writer never repeats itself word for word, so
 * the report is not generated again.
 */
export function verdictFor(
  r: Report,
  recomputedHash: string | null,
  again: TraceResponse
): { verdict: string; detail: string } {
  if (!r.hops || recomputedHash === null)
    return {
      verdict: "NOT CHECKABLE",
      detail: "This report was saved before its trace facts were stored. Write a new report to make it checkable.",
    };
  if (recomputedHash !== r.contentHash)
    return {
      verdict: "ALTERED",
      detail: "The saved report no longer matches its SHA-256 hash. Do not rely on this copy.",
    };
  const intact = "The saved text matches its SHA-256 hash.";
  if (again.source !== r.source)
    return {
      verdict: "NOT COMPARED",
      detail: `${intact} The new trace came back ${again.source}, but the report was made from a ${r.source} trace, so the routes cannot be compared.`,
    };
  const same =
    again.riskScore === r.riskScore && JSON.stringify(again.hops) === JSON.stringify(r.hops);
  return same
    ? { verdict: "REPRODUCED", detail: `${intact} A new trace gave the same transfers and score.` }
    : {
        verdict: "CHANGED",
        detail: `${intact} A new trace gave a different route (${r.hops.length} hops then, ${again.hops.length} now). The wallet has probably moved money since.`,
      };
}
