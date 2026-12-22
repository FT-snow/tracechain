import { describe, test, expect } from "bun:test";
import { simulateTrace } from "@/lib/chain/sandbox";
import { explainRisk } from "@/lib/risk";
import { addressProblem, detectChainCode, explorerTx } from "@/lib/chains";
import { contentHash, reportPayload, type TraceResponse } from "@/lib/client/trace";
import { nextResult } from "@/lib/client/watch";
import { verdictFor, type Report } from "@/lib/client/reports";
import { RECORDED_TRACE, SAMPLE_TRACE } from "@/lib/data";
import { formatAmount } from "@/lib/utils";

const live: TraceResponse = {
  address: SAMPLE_TRACE.address,
  chain: "ETH",
  source: "live",
  probes: ["blockscout"],
  stoppedOn: "exchange",
  hops: SAMPLE_TRACE.hops,
  exchangeMatch: { name: "Binance", depositAddress: SAMPLE_TRACE.hops[3].to, confidence: 0.99 },
  mixerContact: false,
  riskScore: 90,
  riskBreakdown: { hopCount: 4, mixerContact: false, velocity: 0, exchangeConfidence: 0.99 },
  generatedAt: "2026-01-12T12:00:00Z",
};

describe("risk explanation", () => {
  test("parts add up to the sandbox score for many wallets", () => {
    for (let i = 0; i < 500; i++) {
      const s = simulateTrace("0x" + i.toString(16).padStart(40, "0"), "ETH");
      const { total } = explainRisk({
        source: "simulated",
        hopCount: s.hops.length,
        exchangeConfidence: s.exchangeMatch?.confidence ?? null,
        mixerContact: s.mixerContact,
      });
      expect(total).toEqual(s.riskScore);
    }
  });

  test("live weights still match the trace route", async () => {
    const src = await Bun.file("app/api/trace/route.ts").text();
    expect(src.replace(/\s+/g, " ")).toContain("15 + live.hops.length * 10 + (ex ? 35 : 12)");
  });

  test("the published sample and recorded traces carry the score the live formula gives", () => {
    const f = (hopCount: number, c: number | null) =>
      explainRisk({ source: "live", hopCount, exchangeConfidence: c, mixerContact: false }).total;
    expect(f(SAMPLE_TRACE.hops.length, 0.99)).toEqual(SAMPLE_TRACE.riskScore);
    expect(f(RECORDED_TRACE.hops.length, null)).toEqual(RECORDED_TRACE.riskScore);
  });
});

describe("addresses", () => {
  test("detects each format and explains a bad one", () => {
    expect(detectChainCode(SAMPLE_TRACE.address)).toEqual("ETH");
    expect(detectChainCode(RECORDED_TRACE.address)).toEqual("BTC");
    expect(detectChainCode("nope")).toBeNull();
    expect(addressProblem("0x1234")).toContain("40 characters");
    expect(addressProblem(SAMPLE_TRACE.address)).toBeNull();
  });
  test("links live Tron hops, which the engine labels TRON", () => {
    expect(explorerTx("TRON", "ab")).toEqual("https://tronscan.org/#/transaction/ab");
  });
  test("does not claim a coin for a live transfer that may be a token", () => {
    expect(formatAmount(5, "ETH", true)).toEqual("5 ETH or tokens");
    expect(formatAmount(5, "BTC", true)).toEqual("5 BTC");
  });
});

describe("reports", () => {
  test("payload names the wallet and sends confidence as a percentage", () => {
    const p = reportPayload(live, "abc");
    expect(p.victimAddress).toEqual(live.address);
    expect(p.exchangeMatch?.confidence).toEqual(99);
    expect(p.prevHash).toEqual("abc");
  });

  test("verdicts: reproduced, changed, altered, not compared", async () => {
    const base = { address: live.address, hops: live.hops, riskScore: 90, content: "text", prevHash: "" };
    const hash = await contentHash(base);
    const r = { ...base, source: "live", contentHash: hash } as unknown as Report;
    expect(verdictFor(r, hash, live).verdict).toEqual("REPRODUCED");
    expect(verdictFor(r, hash, { ...live, hops: live.hops.slice(0, 2) }).verdict).toEqual("CHANGED");
    expect(verdictFor(r, await contentHash({ ...base, content: "text!" }), live).verdict).toEqual("ALTERED");
    expect(verdictFor(r, hash, { ...live, source: "simulated" }).verdict).toEqual("NOT COMPARED");
    expect(verdictFor({ ...r, hops: undefined }, null, live).verdict).toEqual("NOT CHECKABLE");
  });
});

describe("watch", () => {
  test("alerts only when two live routes differ", () => {
    const first = nextResult(undefined, live, 1);
    expect(first.message).toBeNull();
    expect(nextResult(first.result, live, 2).message).toBeNull();
    const sim = nextResult(first.result, { ...live, source: "simulated", hops: [] }, 3);
    expect(sim.message).toBeNull();
    const moved = nextResult(sim.result, { ...live, hops: live.hops.slice(0, 3), exchangeMatch: null }, 4);
    expect(moved.message).toContain("4 hops before, 3 now");
  });
});
