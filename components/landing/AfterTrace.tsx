import Link from "next/link";
import { EXCHANGE_LABELS } from "@/lib/chain/exchange-labels/dataset";
import Reveal from "./Reveal";

const exchanges = [...new Set(EXCHANGE_LABELS.map((e) => e.name))];

const rows = [
  {
    title: "Watch the wallet",
    href: "/watch",
    text: "Live Watch traces the wallet again every minute while the page is open, and records an alert when the route changes.",
  },
  {
    title: "Re-verify the report",
    href: "/reports",
    text: "Each report keeps its SHA-256 hash and the hash of the one before it. Re-verify tests the saved text and traces the wallet again.",
  },
  {
    title: "See NFT transfers",
    href: "/nft",
    text: "For Ethereum wallets, list the NFTs that moved in and out, with the ones sent to a listed exchange first.",
  },
  {
    title: "Work from a terminal",
    href: "/terminal",
    text: "The same engine runs in the browser terminal, from the command line and through an API with a key.",
  },
];

export default function AfterTrace() {
  return (
    <section className="grid gap-x-12 gap-y-14 px-4 pb-24 md:px-8 md:pb-40 lg:grid-cols-2">
      <Reveal className="lg:sticky lg:top-24 lg:self-start">
        <h2 className="display text-[11vw] sm:text-6xl lg:text-[5vw]">Keep hold of the case</h2>
        <div data-ui className="mt-10 rounded-[10px] bg-surface p-5 md:p-7">
          <p className="text-lg font-medium">Exchange registry</p>
          <p className="mt-1 text-text-secondary">
            {EXCHANGE_LABELS.length} Ethereum wallets of {exchanges.length} exchanges
          </p>
          <ul className="mt-5 divide-y">
            {exchanges.map((name) => {
              const n = EXCHANGE_LABELS.filter((e) => e.name === name).length;
              return (
                <li key={name} className="flex justify-between py-2.5">
                  <span>{name}</span>
                  <span className="num text-text-secondary">
                    {n} {n === 1 ? "wallet" : "wallets"}
                  </span>
                </li>
              );
            })}
          </ul>
          <Link href="/provenance" className="link mt-5 inline-block">
            See every address
          </Link>
        </div>
      </Reveal>
      <div className="space-y-14 lg:pt-2">
        {rows.map((r, i) => (
          <Reveal key={r.title} order={i % 2}>
            <h3 className="display text-4xl">
              <Link href={r.href} className="link">
                {r.title}
              </Link>
            </h3>
            <p className="mt-3 max-w-[48ch] text-lg text-text-secondary">{r.text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
