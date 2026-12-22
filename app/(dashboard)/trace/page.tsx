"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import AddressForm, { type ChainChoice } from "@/components/app/AddressForm";
import { Address, CopyButton, Empty, Notice, PageHeader, Panel, SourceTag } from "@/components/app/ui";
import MoneyTrail from "@/components/trace/MoneyTrail";
import RiskSum from "@/components/trace/RiskSum";
import {
  CHAINS,
  addressProblem,
  chainCode,
  chainName,
  detectChainCode,
  explorerTx,
  type ChainCode,
} from "@/lib/chains";
import { fetchTrace, isAbort, remember, stopReason, type TraceResponse } from "@/lib/client/trace";
import { formatAmount, formatTime } from "@/lib/utils";

const FundFlowGraph = dynamic(() => import("@/components/graph/FundFlowGraph"), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full" />,
});

export default function TracePage() {
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<ChainChoice>("AUTO");
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [running, setRunning] = useState<{ address: string; chain: ChainCode } | null>(null);
  const [trace, setTrace] = useState<TraceResponse | null>(null);
  const abort = useRef<AbortController | null>(null);

  const run = useCallback(async (target: string, on: ChainCode) => {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setRunning({ address: target, chain: on });
    setTrace(null);
    setFailure(null);
    window.history.replaceState(null, "", `/trace?address=${encodeURIComponent(target)}&chain=${on}`);
    try {
      const t = await fetchTrace(target, on, ctl.signal);
      if (ctl.signal.aborted) return;
      setTrace(t);
      remember(t);
    } catch (e) {
      if (!isAbort(e)) setFailure(e instanceof Error ? e.message : "The trace failed.");
    } finally {
      if (abort.current === ctl) setRunning(null);
    }
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const a = q.get("address")?.trim();
    const c = chainCode(q.get("chain") ?? "");
    // deferred so React's development double-mount starts one trace, not two
    const t = setTimeout(() => {
      if (!a) return;
      setAddress(a);
      if (c) setChain(c);
      const problem = addressProblem(a);
      if (problem) setError(problem);
      else void run(a, c ?? detectChainCode(a) ?? "ETH");
    }, 0);
    return () => {
      clearTimeout(t);
      abort.current?.abort();
    };
  }, [run]);

  return (
    <>
      <PageHeader title="Trace a wallet">
        Follows the largest onward transfer from the reported wallet, up to four hops, until it
        reaches a listed exchange wallet.
      </PageHeader>

      <AddressForm
        label="Wallet address from the complaint"
        button="Trace wallet"
        value={address}
        onChange={setAddress}
        chain={chain}
        onChain={setChain}
        onSubmit={run}
        busy={!!running}
        onCancel={() => abort.current?.abort()}
        error={error}
        onError={setError}
        hint="Bitcoin, Ethereum, BNB Smart Chain and Tron."
      />

      <div aria-live="polite" className="sr-only">
        {running
          ? "Trace running."
          : trace
            ? `Trace finished. ${trace.source === "live" ? "Live" : "Simulated"} result, ${trace.hops.length} hops.`
            : ""}
      </div>

      {running && <Running chain={running.chain} />}

      {failure && (
        <Notice tone="error" title="The trace did not finish">
          {failure}
        </Notice>
      )}

      {trace && (
        <Result
          trace={trace}
          onRetry={() => run(trace.address, chainCode(trace.chain) ?? "ETH")}
        />
      )}

      {!trace && !running && !failure && (
        <Empty title="No wallet traced yet">
          The result shows each transfer with its transaction hash, where the trace stopped and
          why, and how the risk score was added up.
        </Empty>
      )}
    </>
  );
}

function Running({ chain }: { chain: ChainCode }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Panel title={`Reading ${CHAINS[chain].name} transfers`} aside={<span className="num">{seconds} s</span>}>
      <div className="grid gap-6 sm:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="skeleton h-5 w-5 rounded-full" />
            <div className="skeleton mt-4 h-4 w-28" />
            <div className="skeleton mt-2 h-4 w-36" />
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-text-secondary">
        {seconds < 15
          ? "Each hop waits for the previous one."
          : "The data source is slow and is being asked again. You can keep waiting or cancel."}
      </p>
    </Panel>
  );
}

function Result({ trace, onRetry }: { trace: TraceResponse; onRetry: () => void }) {
  const router = useRouter();
  const [view, setView] = useState<"trail" | "3d">("trail");
  const live = trace.source === "live";
  const ex = trace.exchangeMatch;
  const chain = chainName(trace.chain);
  const query = `address=${encodeURIComponent(trace.address)}&chain=${chainCode(trace.chain) ?? ""}`;

  return (
    <div className="space-y-6">
      {!live && (
        <Notice
          tone="warning"
          title="Simulated result. Do not use it as evidence."
          action={
            <button type="button" onClick={onRetry} className="btn btn-ghost">
              Try live again
            </button>
          }
        >
          No live transfers came back for this wallet, so the sandbox engine generated this route.
          The wallets, transactions, amounts and exchange below are not real.
        </Notice>
      )}

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
          <div className="min-w-0">
            <h2 className="display text-3xl md:text-4xl">
              {ex ? (
                <>{live ? `The money reached ${ex.name}` : `Simulated route to ${ex.name}`}</>
              ) : (
                "No exchange named"
              )}
            </h2>
            <p className="mt-2 max-w-[62ch] text-text-secondary">
              {ex && live
                ? "The last wallet matches the exchange registry exactly. Ask the exchange to confirm the wallet and the account behind it."
                : stopReason(trace)}
              {!ex && live && chainCode(trace.chain) !== "ETH" &&
                ` The registry lists Ethereum wallets only, so a ${chain} trace cannot name an exchange yet.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => router.push(`/reports?${query}`)}
              className={`btn ${live ? "btn-primary" : "btn-ghost"}`}
            >
              Write report
            </button>
            <button
              type="button"
              onClick={() => router.push(`/watch?${query}`)}
              className="btn btn-ghost"
            >
              Watch wallet
            </button>
            <CopyButton text={trace.address} label="Copy address" />
          </div>
        </div>

        <div className="mt-8 flex gap-5 border-b text-sm" role="group" aria-label="Route view">
          {(
            [
              ["trail", "Trail"],
              ["3d", "3D view"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={`-mb-px min-h-11 border-b-2 ${
                view === id
                  ? "border-text-primary text-text-primary"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-7">
          {view === "trail" ? (
            <MoneyTrail start={trace.address} hops={trace.hops} exchange={ex?.name} live={live} />
          ) : (
            <div className="h-[22rem]">
              <FundFlowGraph hops={trace.hops} startAddress={trace.address} exchange={ex?.name} />
            </div>
          )}
        </div>
      </Panel>

      <Panel
        title="Transfers"
        aside={live ? "Open a transaction to check it on a public explorer" : "Generated, so there is nothing to check"}
      >
        <ul className="-my-3.5 divide-y">
          {trace.hops.map((h) => {
            const url = live ? explorerTx(h.chain, h.txHash) : null;
            return (
              <li
                key={h.hopNumber}
                className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-3.5 text-sm lg:grid-cols-[1.5rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-baseline"
              >
                <span className="num text-text-muted">{h.hopNumber}</span>
                <span>
                  <Address value={h.from} />
                  <span className="text-text-muted"> to </span>
                  <Address value={h.to} />
                </span>
                <span className="num col-start-2 lg:col-start-auto lg:text-right">
                  {formatAmount(h.amount, h.chain, live)}
                </span>
                <span className="num col-start-2 text-text-secondary lg:col-start-auto lg:text-right">
                  {formatTime(h.timestamp)}
                </span>
                <span className="col-start-2 lg:col-start-auto lg:text-right">
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link mono inline-flex items-center gap-1"
                    >
                      {h.txHash.slice(0, 12)}…
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only">Open transaction in a new tab</span>
                    </a>
                  ) : (
                    <span className="mono text-text-muted">{h.txHash.slice(0, 12)}…</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {live && chainCode(trace.chain) !== "BTC" && (
          <p className="mt-6 text-sm text-text-muted">
            The data source does not say whether an amount is the native coin or a token. Open the
            transaction to see which one moved.
          </p>
        )}
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="How the risk score adds up">
          <RiskSum
            score={trace.riskScore}
            source={trace.source}
            hopCount={trace.hops.length}
            exchangeConfidence={ex?.confidence ?? null}
            mixerContact={trace.mixerContact}
          />
        </Panel>
        <Panel title="Where this result comes from" aside={<SourceTag source={trace.source} />}>
          <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm">
            <Row k="Reported wallet">
              <span className="mono break-all">{trace.address}</span>
            </Row>
            <Row k="Blockchain">{chain}</Row>
            <Row k="Data source">{live ? trace.probes.join(", ") : "Sandbox engine"}</Row>
            <Row k="Traced at">{formatTime(trace.generatedAt)}</Row>
            <Row k="Trace stopped">{stopReason(trace)}</Row>
            {ex && (
              <Row k="Matched wallet">
                <span className="mono break-all">{ex.depositAddress}</span>
              </Row>
            )}
            <Row k="Mixer contact">
              {live
                ? "Not checked in live traces"
                : trace.mixerContact
                  ? "Yes, in the simulation"
                  : "None, in the simulation"}
            </Row>
            <Row k="Transfer speed">{live ? "Not measured in live traces" : "Simulated"}</Row>
          </dl>
        </Panel>
      </div>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-text-secondary">{k}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}
