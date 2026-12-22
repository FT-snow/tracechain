"use client";

import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import MoneyTrail from "@/components/trace/MoneyTrail";
import RiskSum from "@/components/trace/RiskSum";
import { SAMPLE_TRACE } from "@/lib/data";

const FORMATS = [
  ["Ethereum", "0x…"],
  ["BNB Smart Chain", "0x…, chosen by you"],
  ["Bitcoin", "1…, 3… or bc1…"],
  ["Tron", "T…"],
];

const last = SAMPLE_TRACE.hops[SAMPLE_TRACE.hops.length - 1];

function Screen({ children }: { children: ReactNode }) {
  return (
    <div data-ui className="w-full max-w-[27rem] rounded-[10px] bg-bg p-5 text-text-primary md:p-6">
      {children}
    </div>
  );
}

export default function Stages({ digest }: { digest: string }) {
  const [at, setAt] = useState(0);

  const stages: { name: string; clause: string; text: string; ui: ReactNode }[] = [
    {
      name: "Report",
      clause: "Start with one wallet address",
      text: "Paste the wallet the victim reported. The blockchain is read from the shape of the address.",
      ui: (
        <Screen>
          <p className="text-sm font-medium">Wallet address from the complaint</p>
          <p className="mono mt-2 break-all rounded-md border border-control bg-surface px-3 py-2.5 text-sm">
            {SAMPLE_TRACE.address}
          </p>
          <p className="mt-2 text-sm text-text-secondary">Ethereum address.</p>
          <dl className="mt-6 grid grid-cols-[1fr_auto] gap-y-2.5 text-sm">
            {FORMATS.map(([name, form]) => (
              <Fragment key={name}>
                <dt>{name}</dt>
                <dd className="mono text-text-secondary">{form}</dd>
              </Fragment>
            ))}
          </dl>
        </Screen>
      ),
    },
    {
      name: "Follow",
      clause: "Follow the largest transfer out",
      text: "At each wallet the engine takes the largest onward transfer it finds, up to four hops, and keeps each transaction hash.",
      ui: (
        <Screen>
          <MoneyTrail
            start={SAMPLE_TRACE.address}
            hops={SAMPLE_TRACE.hops}
            exchange={SAMPLE_TRACE.exchange}
            upTo={3}
          />
        </Screen>
      ),
    },
    {
      name: "Match",
      clause: "Name the exchange, show the sum",
      text: "The last wallet must equal an address in the exchange registry. The risk score is a plain addition you can explain.",
      ui: (
        <Screen>
          <p className="text-lg font-medium text-risk-hi">{SAMPLE_TRACE.exchange}</p>
          <p className="mono mt-1 break-all text-sm text-text-secondary">{last.to}</p>
          <div className="mt-6">
            <RiskSum
              score={SAMPLE_TRACE.riskScore}
              source="live"
              hopCount={SAMPLE_TRACE.hops.length}
              exchangeConfidence={0.99}
              mixerContact={false}
            />
          </div>
        </Screen>
      ),
    },
    {
      name: "File",
      clause: "Draft the report and the letter",
      text: "You get a draft investigation report and a freeze request letter. The officer checks, corrects and certifies them.",
      ui: (
        <Screen>
          <p className="text-lg font-medium">Draft report</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>Summary and transfer timeline</li>
            <li>Risk assessment and exchange</li>
            <li>Recommended actions</li>
            <li>Freeze request letter to {SAMPLE_TRACE.exchange}</li>
          </ul>
          <p className="mt-6 text-sm text-text-secondary">SHA-256 of the sample trace facts</p>
          <p className="mono mt-1 break-all text-sm">{digest}</p>
        </Screen>
      ),
    },
  ];
  const s = stages[at];

  return (
    <section id="how" aria-label="How a trace works" className="on-light bg-[#f5f5f5] text-black">
      <div className="grid lg:min-h-[37rem] lg:grid-cols-2">
        <div className="order-2 flex flex-col justify-between gap-8 px-4 py-8 md:px-8 lg:order-1 lg:py-14">
          <div aria-live="polite">
            <h2 className="display min-h-[2.04em] text-[10.5vw] sm:text-6xl lg:text-[5vw]">{s.clause}</h2>
            <p className="mt-6 min-h-[6.5rem] max-w-[42ch] text-lg sm:min-h-0">{s.text}</p>
          </div>
        </div>
        <div className="order-1 flex min-h-[33rem] items-center justify-center bg-[#dcdcdc] px-4 py-8 lg:order-2 lg:py-14">
          {s.ui}
        </div>
      </div>
      <div className="px-4 pb-8 md:px-8 lg:pb-12">
        <input
          type="range"
          min={0}
          max={3}
          step={1}
          value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label="Stage of the trace"
          aria-valuetext={`${s.name}: ${s.clause}`}
          className="stage-range"
          style={{ "--fill": `${(at / 3) * 100}%` } as CSSProperties}
        />
        <div className="flex justify-between">
          {stages.map((x, i) => (
            <button
              key={x.name}
              type="button"
              onClick={() => setAt(i)}
              aria-pressed={i === at}
              className={`min-h-11 py-2 ${i === at ? "font-medium" : "text-[#555] hover:text-black"}`}
            >
              {x.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
