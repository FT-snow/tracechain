import type { CSSProperties } from "react";
import MoneyTrail from "@/components/trace/MoneyTrail";
import { SAMPLE_TRACE } from "@/lib/data";
import { shortenAddress } from "@/lib/utils";
import TraceForm from "./TraceForm";

const delay = (d: number) => ({ "--d": d }) as CSSProperties;

export default function Hero() {
  return (
    <section className="px-4 pb-24 pt-6 md:px-8 md:pb-40">
      <h1 className="display rise text-[13.5vw] leading-[0.98] sm:text-[11vw] lg:text-[10.4vw]">
        <span className="flex flex-wrap items-center gap-x-[0.22em] lg:flex-nowrap">
          Follow{" "}
          <span
            data-ui
            className="mono inline-flex min-w-0 items-center rounded-[0.12em] bg-surface-3 px-[0.22em] py-[0.13em] text-[0.62em] tracking-[-0.06em]"
          >
            {shortenAddress(SAMPLE_TRACE.address)}
          </span>
        </span>
        <span className="block">to the exchange</span>
      </h1>

      <div
        className="rise mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-2 lg:items-start"
        style={delay(1)}
      >
        <p className="max-w-[46ch] text-xl leading-normal">
          TraceChain helps cybercrime investigators follow stolen crypto. Enter the wallet a victim
          reported. It lists every transfer it follows and names the exchange when the money reaches
          a known exchange wallet.
        </p>
        <TraceForm />
      </div>

      <figure data-ui className="rise mt-9 rounded-[10px] bg-surface p-5 md:p-9" style={delay(2)}>
        <MoneyTrail
          start={SAMPLE_TRACE.address}
          hops={SAMPLE_TRACE.hops}
          exchange={SAMPLE_TRACE.exchange}
        />
        <figcaption className="mt-9 text-text-secondary">
          Sample trace. The wallets, amounts and times are made up; the last wallet is a real
          Binance entry in the exchange registry.
        </figcaption>
      </figure>
    </section>
  );
}
