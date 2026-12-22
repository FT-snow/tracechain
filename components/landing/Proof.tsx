import { ArrowUpRight } from "lucide-react";
import MoneyTrail from "@/components/trace/MoneyTrail";
import { RECORDED_TRACE } from "@/lib/data";
import { explorerTx } from "@/lib/chains";
import { formatAmount } from "@/lib/utils";
import Reveal from "./Reveal";

export default function Proof() {
  return (
    <section id="proof" className="px-4 py-24 md:px-8 md:py-40">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-2 lg:items-end">
        <Reveal>
          <h2 className="display text-[11vw] sm:text-6xl lg:text-[5vw]">Check a real trace yourself</h2>
        </Reveal>
        <Reveal order={1}>
          <p className="max-w-[52ch] text-lg">
            This one is not a sample. It is an unedited live run from {RECORDED_TRACE.recordedOn} on a
            public Bitcoin wallet that has no link to any case. Both transactions are on the public
            ledger, so you can check them without TraceChain.
          </p>
        </Reveal>
      </div>

      <Reveal order={2} className="mt-12">
        <div data-ui className="grid gap-8 rounded-[10px] bg-surface p-5 md:p-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <MoneyTrail startLabel="Starting wallet" start={RECORDED_TRACE.address} hops={RECORDED_TRACE.hops} live />
            <p className="mt-9 max-w-[56ch] text-text-secondary">
              The trace stopped after two hops because no further outgoing transfer was found. No
              exchange was named, and the result says so.
            </p>
          </div>
          <ul className="space-y-6">
            {RECORDED_TRACE.hops.map((h) => (
              <li key={h.txHash}>
                <p className="num text-lg font-medium">{formatAmount(h.amount, h.chain, true)}</p>
                <a
                  href={explorerTx(h.chain, h.txHash) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link mono mt-1 block break-all text-sm text-text-secondary hover:text-text-primary"
                >
                  {h.txHash}
                </a>
                <a
                  href={explorerTx(h.chain, h.txHash) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost mt-3"
                >
                  Open on mempool.space
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
