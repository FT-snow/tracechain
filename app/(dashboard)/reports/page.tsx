"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import AddressForm, { type ChainChoice } from "@/components/app/AddressForm";
import Markdown from "@/components/app/Markdown";
import { Address, Empty, Notice, PageHeader, SourceTag } from "@/components/app/ui";
import { chainCode, chainName, detectChainCode, type ChainCode } from "@/lib/chains";
import {
  NO_CHAIN,
  NO_REPORTS,
  REPORTS_KEY,
  REPORT_CHAIN_KEY,
  verdictFor,
  type Report,
} from "@/lib/client/reports";
import { readStored, useStored, writeStored } from "@/lib/client/storage";
import { contentHash, fetchTrace, isAbort, postJson, reportPayload } from "@/lib/client/trace";
import { formatTime, shortenAddress } from "@/lib/utils";

interface ReportResponse {
  report: string;
  sha256Hash: string;
  contentHash?: string;
  prevHash?: string;
  datasetVersion?: number;
  datasetSha?: string;
}

const PRINT_CSS = `
body { font: 11pt/1.5 Georgia, "Times New Roman", serif; color: #111; margin: 2.5rem auto; max-width: 46rem; padding: 0 1rem; }
h1 { font-size: 20pt; line-height: 1.2; margin: 0 0 .5rem; }
h3 { font-size: 14pt; margin-top: 1.6rem; } h4 { font-size: 11.5pt; margin-top: 1.2rem; }
h3, h4 { break-after: avoid; } tr { break-inside: avoid; }
table { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
th, td { border-bottom: 1px solid #bbb; padding: .3rem .4rem .3rem 0; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
hr { border: 0; border-top: 1px solid #bbb; margin: 1.6rem 0; }
.warn { border: 2px solid #111; padding: .6rem .8rem; font-weight: bold; }
.facts { font: 8.5pt/1.5 "Courier New", monospace; overflow-wrap: anywhere; border-top: 1px solid #bbb; margin-top: 2rem; padding-top: .8rem; }
`;

const SIMULATED_WARNING =
  "Simulated trace, not evidence. The wallets, transactions and exchange in this report are not real. Do not send the letter.";

export default function ReportsPage() {
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<ChainChoice>("AUTO");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [step, setStep] = useState<"trace" | "write" | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reports] = useStored(REPORTS_KEY, NO_REPORTS);
  const abort = useRef<AbortController | null>(null);

  const write = useCallback(async (target: string, on: ChainCode) => {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setFailure(null);
    setStep("trace");
    try {
      const trace = await fetchTrace(target, on, ctl.signal);
      setStep("write");
      const hashes = readStored(REPORT_CHAIN_KEY, NO_CHAIN);
      const prevHash = hashes[hashes.length - 1] ?? "";
      const rep = await postJson<ReportResponse>("/api/report", reportPayload(trace, prevHash), ctl.signal);
      if (ctl.signal.aborted) return;
      const entry: Report = {
        id: crypto.randomUUID(),
        address: trace.address,
        chain: trace.chain,
        source: trace.source,
        hops: trace.hops,
        riskScore: trace.riskScore,
        content: rep.report,
        createdAt: Date.now(),
        sha256Hash: rep.sha256Hash,
        contentHash: rep.contentHash ?? rep.sha256Hash,
        prevHash: rep.prevHash ?? prevHash,
        datasetVersion: rep.datasetVersion ?? 0,
        datasetSha: rep.datasetSha ?? "",
      };
      const saved =
        writeStored(REPORTS_KEY, [entry, ...readStored(REPORTS_KEY, NO_REPORTS)]) &&
        writeStored(REPORT_CHAIN_KEY, [...hashes, entry.contentHash]);
      if (!saved)
        throw new Error("The report was written but this browser has no room to save it. Export and clear older reports.");
      setOpenId(entry.id);
      setAddress("");
    } catch (e) {
      if (!isAbort(e)) setFailure(e instanceof Error ? e.message : "The report was not written.");
    } finally {
      if (abort.current === ctl) setStep(null);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      const a = q.get("address")?.trim() ?? "";
      const format = detectChainCode(a);
      if (!format) return;
      // a reload must not write, and hash, the same report again
      window.history.replaceState(null, "", "/reports");
      setAddress(a);
      void write(a, chainCode(q.get("chain") ?? "") ?? format);
    }, 0);
    return () => {
      clearTimeout(t);
      abort.current?.abort();
    };
  }, [write]);

  return (
    <>
      <PageHeader title="Reports">
        Traces the wallet again, then drafts an investigation report and a freeze request letter. The
        investigating officer checks, corrects and certifies the draft before it is used.
      </PageHeader>

      <AddressForm
        label="Wallet to report on"
        button="Write report"
        value={address}
        onChange={setAddress}
        chain={chain}
        onChain={setChain}
        onSubmit={write}
        busy={!!step}
        onCancel={() => abort.current?.abort()}
        error={error}
        onError={setError}
      />

      {step && (
        <div className="card p-5 md:p-6" role="status">
          <p className="font-medium">{step === "trace" ? "Tracing the wallet…" : "Writing the draft…"}</p>
          <div className="mt-5 space-y-3" aria-hidden="true">
            {["w-1/3", "w-full", "w-11/12", "w-4/5"].map((w) => (
              <div key={w} className={`skeleton h-4 ${w}`} />
            ))}
          </div>
        </div>
      )}

      {failure && (
        <Notice tone="error" title="No report was saved">
          {failure}
        </Notice>
      )}

      {reports.length === 0 && !step ? (
        <Empty title="No reports on this device">
          Each report is saved here with its SHA-256 hash and the hash of the report before it, so a
          later change to either one shows.
        </Empty>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id}>
              <ReportCard
                report={r}
                open={openId === r.id}
                onToggle={() => setOpenId(openId === r.id ? null : r.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ReportCard({
  report: r,
  open,
  onToggle,
}: {
  report: Report;
  open: boolean;
  onToggle: () => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const verify = async () => {
    setChecking(true);
    setProblem(null);
    try {
      const hash = r.hops
        ? await contentHash({
            address: r.address,
            hops: r.hops,
            riskScore: r.riskScore ?? 0,
            content: r.content,
            prevHash: r.prevHash,
          })
        : null;
      const again = await fetchTrace(r.address, chainCode(r.chain ?? ""));
      const verify = { ...verdictFor(r, hash, again), verifiedAt: Date.now() };
      writeStored(
        REPORTS_KEY,
        readStored(REPORTS_KEY, NO_REPORTS).map((x) => (x.id === r.id ? { ...x, verify } : x))
      );
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "The check did not finish.");
    } finally {
      setChecking(false);
    }
  };

  const print = () => {
    const w = window.open("", "_blank");
    if (!w) {
      setProblem("The browser blocked the print window. Allow pop-ups for this site and try again.");
      return;
    }
    const d = w.document;
    d.title = `TraceChain report ${shortenAddress(r.address, 8, 6)}`;
    const css = d.createElement("style");
    css.textContent = PRINT_CSS;
    d.head.append(css);
    const add = (tag: string, text: string, cls = "") => {
      const el = d.createElement(tag);
      el.textContent = text;
      el.className = cls;
      d.body.append(el);
      return el;
    };
    add("h1", "TraceChain draft report");
    if (r.source === "simulated") add("p", SIMULATED_WARNING, "warn");
    if (!r.source) add("p", "This report does not record whether its trace was live or simulated.", "warn");
    const content = d.createElement("div");
    content.innerHTML = body.current?.innerHTML ?? "";
    d.body.append(content);
    add(
      "div",
      [
        `Wallet: ${r.address}`,
        `Trace source: ${r.source ?? "not recorded"}`,
        `SHA-256 of trace facts and text: ${r.contentHash || r.sha256Hash}`,
        `Previous report hash: ${r.prevHash || "none, first report"}`,
        `Exchange registry: version ${r.datasetVersion}, SHA-256 starts ${r.datasetSha}`,
        `Written: ${new Date(r.createdAt).toISOString()}`,
        `Verified: ${r.verify ? `${r.verify.verdict}, ${new Date(r.verify.verifiedAt).toISOString()}` : "not yet"}`,
      ].join("\n"),
      "facts"
    ).style.whiteSpace = "pre-wrap";
    w.setTimeout(() => w.print(), 300);
  };

  return (
    <article className="card">
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-4 rounded-[10px] px-5 py-4 text-left transition-colors hover:bg-surface-2 md:px-6"
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Address value={r.address} />
              {r.source && <SourceTag source={r.source} />}
            </span>
            <span className="num mt-1 block text-sm font-normal text-text-secondary">
              {formatTime(r.createdAt)}
              {r.chain && `, ${chainName(r.chain)}`}
            </span>
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-text-secondary transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </h2>

      {open && (
        <div className="space-y-5 px-5 pb-6 pt-2 md:px-6">
          {r.source === "simulated" ? (
            <Notice tone="warning" title="Simulated trace, not evidence">
              The wallets, transactions and exchange in this report are not real. Do not send the
              letter.
            </Notice>
          ) : (
            <Notice tone="info" title="Check before you certify">
              The text is written by a language model from the trace facts. Live traces do not check
              for mixers or measure transfer speed, so read a “no” or a zero there as “not checked”.
            </Notice>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={print} className="btn btn-primary">
              Export PDF
            </button>
            <button type="button" onClick={verify} disabled={checking} className="btn btn-ghost">
              {checking ? "Verifying…" : "Re-verify"}
            </button>
          </div>

          <div aria-live="polite">
            {problem && <Notice tone="error">{problem}</Notice>}
            {!problem && r.verify && (
              <p className="text-sm">
                <span
                  className={`font-medium ${
                    r.verify.verdict === "REPRODUCED"
                      ? "text-risk-low"
                      : r.verify.verdict === "ALTERED"
                        ? "text-risk-hi"
                        : "text-risk-med"
                  }`}
                >
                  {r.verify.verdict}
                </span>{" "}
                <span className="text-text-secondary">
                  {r.verify.detail} Checked {formatTime(r.verify.verifiedAt)}.
                </span>
              </p>
            )}
          </div>

          <div ref={body} className="max-w-[78ch]">
            <Markdown text={r.content} />
          </div>

          <dl className="grid gap-x-6 gap-y-1 rounded-md bg-surface-2 px-4 py-3.5 text-sm md:grid-cols-[11rem_minmax(0,1fr)] md:gap-y-2">
            <dt className="text-text-secondary">SHA-256 hash</dt>
            <dd className="mono break-all">{r.contentHash || r.sha256Hash}</dd>
            <dt className="text-text-secondary">Previous report</dt>
            <dd className="mono break-all">{r.prevHash || "None, this is the first"}</dd>
            <dt className="text-text-secondary">Exchange registry</dt>
            <dd>
              Version {r.datasetVersion}, <span className="mono">{r.datasetSha}</span>
            </dd>
          </dl>
        </div>
      )}
    </article>
  );
}
