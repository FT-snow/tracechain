"use client";

import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/app/ui";
import { chainCode } from "@/lib/chains";
import { formatAmount } from "@/lib/utils";
import { apiHeaders as headers, reportPayload, type TraceResponse } from "@/lib/client/trace";

interface Line {
  text: string;
  dim?: boolean;
}

const SIMULATED =
  "SIMULATED RESULT, NOT EVIDENCE. No live transfers came back, so these wallets and transactions are not real.";

const HELP = [
  "commands:",
  "  trace <address> [chain]    trace a wallet; chain is BTC, ETH, BSC or TRX",
  "  nft <eth-address>          NFT transfers of an Ethereum wallet",
  "  report <address> [chain]   draft an investigation report",
  "  status                     test the tracing and NFT services",
  "  clear                      clear the screen",
  "  help                       this list",
];

export default function TerminalPage() {
  const [lines, setLines] = useState<Line[]>([
    { text: "TraceChain terminal" },
    { text: "Type help for the commands. Arrow up brings back the last one.", dim: true },
    { text: "" },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useRef<string[]>([]);
  const cursor = useRef(-1);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight });
  }, [lines]);

  const push = (text: string, dim = false) =>
    setLines((l) => [...l, { text, dim }]);

  const short = (a: string) =>
    !a ? "" : a.length > 16 ? a.slice(0, 10) + "…" + a.slice(-4) : a;

  const time = (t: number) =>
    new Date(t).toISOString().slice(0, 16).replace("T", " ");

  const runTrace = async (addr: string, chain?: string) => {
    push(`tracing ${addr} …`, true);
    const res = await fetch("/api/trace", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ address: addr, chain }),
    });
    const d = await res.json();
    if (!res.ok) {
      push(`error: ${d.error || res.status}`);
      return;
    }
    if (d.source !== "live") push(SIMULATED);
    push(
      `chain: ${d.chain}   risk: ${d.riskScore}/99   source: ${d.source}${
        d.stoppedOn && d.source === "live" ? `   stopped: ${d.stoppedOn}` : ""
      }`
    );
    if (d.exchangeMatch)
      push(
        `exchange: ${d.exchangeMatch.name} (${Math.round(
          d.exchangeMatch.confidence * 100
        )}%) deposit ${short(d.exchangeMatch.depositAddress)}`
      );
    push("");
    for (const h of d.hops) {
      push(`${h.hopNumber}  ${short(h.from)} → ${short(h.to)}`);
      push(`   ${formatAmount(h.amount, h.chain, d.source === "live")}, ${time(h.timestamp)} UTC`);
      push(`   ${h.txHash}`, true);
    }
    push(`${d.hops.length} hops · source ${d.source}`);
  };

  const runNft = async (addr: string) => {
    push(`nft ${addr} …`, true);
    const res = await fetch("/api/nft", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ address: addr }),
    });
    const d = await res.json();
    if (!res.ok) {
      push(`error: ${d.error || res.status}`);
      return;
    }
    push(
      `received ${d.summary.received} · sent ${d.summary.sent} · flagged ${d.summary.flagged} · collections ${d.summary.collections}`
    );
    push("");
    for (const t of d.transfers.slice(0, 15)) {
      push(
        `${t.collection.slice(0, 24).padEnd(24)} #${String(t.tokenId).slice(0, 10).padEnd(10)} ${t.from.slice(0, 8)}…→${t.to.slice(0, 8)}…${t.toExchange ? ` [${t.toExchange}]` : ""}`
      );
    }
    push(`${d.transfers.length} transfers · source ${d.source}`);
  };

  const runStatus = async () => {
    push("testing the services …", true);
    const t0 = Date.now();
    const res = await fetch("/api/trace", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ address: "0x28C6c06298d514Db089934071355E5743bf21d60" }),
    });
    const d = await res.json();
    if (!res.ok) {
      push(`trace engine: FAIL (${d.error || res.status})`);
      return;
    }
    push(
      `trace engine: ${d.source === "live" ? "OK, live data" : "ANSWERING WITH SIMULATED DATA"}   latency: ${Date.now() - t0}ms`
    );
    const rn = await fetch("/api/nft", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ address: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045" }),
    });
    push(`nft engine: ${rn.ok ? "OK" : "FAIL"}   source: blockscout`);
  };

  const runReport = async (addr: string, chain?: string) => {
    push(`report ${addr}: tracing, then writing …`, true);
    const res = await fetch("/api/trace", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ address: addr, chain }),
    });
    const trace: TraceResponse & { error?: string } = await res.json();
    if (!res.ok) {
      push(`error: ${trace.error || res.status}`);
      return;
    }
    push(`trace done (${trace.source}, ${trace.hops.length} hops) · writing the draft …`, true);
    const rr = await fetch("/api/report", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(reportPayload(trace)),
    });
    const rep = await rr.json();
    if (!rr.ok) {
      push(`error: ${rep.error || rr.status}`);
      return;
    }
    if (trace.source !== "live") push(SIMULATED);
    const content: string = rep.report ?? String(rep);
    content.split("\n").slice(0, 60).forEach((l) => push(l, !l.startsWith("#")));
    if (content.split("\n").length > 60) push("… (truncated at 60 lines)");
  };

  const submit = async (text = input) => {
    const cmd = text.trim();
    setInput("");
    if (!cmd) return;
    history.current = [cmd, ...history.current.filter((c) => c !== cmd)].slice(0, 50);
    cursor.current = -1;
    push(`$ ${cmd}`);
    const [base, ...rest] = cmd.split(/\s+/);

    if (base === "clear") {
      setLines([]);
      return;
    }
    if (base === "help" || base === "?") {
      HELP.forEach((h) => push(h, h.startsWith(" ")));
      push("");
      return;
    }
    if (["trace", "nft", "report"].includes(base) && !rest[0]) {
      push(`${base} needs a wallet address`, true);
      return;
    }
    const chain = rest[1] ? chainCode(rest[1]) : undefined;
    if (chain === null) {
      push("unknown chain: use BTC, ETH, BSC or TRX", true);
      return;
    }
    setBusy(true);
    try {
      if (base === "trace" && rest[0]) await runTrace(rest[0], chain);
      else if (base === "nft" && rest[0]) await runNft(rest[0]);
      else if (base === "report" && rest[0]) await runReport(rest[0], chain);
      else if (base === "status") await runStatus();
      else push(`unknown command: ${base}. Type help.`, true);
    } catch {
      push("error: request failed");
    } finally {
      setBusy(false);
      push("");
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0);
    }
  };

  return (
    <>
      <PageHeader title="Terminal">
        The command line version of TraceChain, in the browser. It uses the same engine.
      </PageHeader>

      <div className="card overflow-hidden">
        <div
          ref={boxRef}
          role="log"
          aria-label="Terminal output"
          tabIndex={0}
          className="mono h-[52dvh] overflow-auto p-4 text-sm leading-relaxed md:p-5"
        >
          {lines.map((l, i) => (
            <div
              key={i}
              className={`min-h-[1.4em] whitespace-pre-wrap [overflow-wrap:anywhere] ${
                l.text.startsWith("SIMULATED") || l.text.includes("SIMULATED DATA")
                  ? "text-risk-med"
                  : l.text.startsWith("error")
                    ? "text-risk-hi"
                    : l.dim
                      ? "text-text-muted"
                      : "text-text-primary"
              }`}
            >
              {l.text}
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void submit();
          }}
          className="flex items-center gap-3 bg-surface-2 p-3"
        >
          <label htmlFor="cmd" className="sr-only">
            Command
          </label>
          <input
            id="cmd"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              cursor.current = Math.max(
                -1,
                Math.min(history.current.length - 1, cursor.current + (e.key === "ArrowUp" ? 1 : -1))
              );
              setInput(history.current[cursor.current] ?? "");
            }}
            readOnly={busy}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="field mono"
            placeholder={busy ? "Working…" : "trace <address>"}
          />
          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy ? "Running…" : "Run"}
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {["help", "status", "trace 1P5ZEDWTKTFGxQjZphgWPQUpe554WKDfHQ"].map((c) => (
          <button
            key={c}
            type="button"
            disabled={busy}
            onClick={() => void submit(c)}
            className="btn btn-ghost mono max-w-full text-sm"
          >
            <span className="truncate">{c}</span>
          </button>
        ))}
      </div>
    </>
  );
}
