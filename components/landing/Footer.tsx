import Link from "next/link";
import Reveal from "./Reveal";
import TraceForm from "./TraceForm";

const links = [
  { label: "Trace", href: "/trace" },
  { label: "Live Watch", href: "/watch" },
  { label: "Reports", href: "/reports" },
  { label: "NFTs", href: "/nft" },
  { label: "Heat Map", href: "/heatmap" },
  { label: "Provenance", href: "/provenance" },
  { label: "Terminal", href: "/terminal" },
  { label: "Settings", href: "/settings" },
];

export default function Footer() {
  return (
    <footer className="on-light overflow-hidden bg-[#f5f5f5] text-black">
      <div className="grid gap-x-12 gap-y-12 px-4 pt-20 md:px-8 md:pt-28 lg:grid-cols-2">
        <Reveal>
          <h2 className="display text-[13vw] sm:text-7xl lg:text-[7vw]">Have a wallet to follow?</h2>
        </Reveal>
        <Reveal order={1} className="lg:pt-3">
          <TraceForm light />
          <nav aria-label="Product" className="mt-12">
            <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block py-2.5 hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Reveal>
      </div>
      <div className="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-2 px-4 text-sm md:px-8">
        <p>Built for problem statement SIH26183, Ministry of Home Affairs.</p>
        <a className="hover:underline" href="https://github.com/FT-snow/tracechain">
          Source code on GitHub
        </a>
      </div>
      <p
        aria-hidden="true"
        className="display -mb-[0.2em] mt-6 whitespace-nowrap px-4 text-[21.4vw] leading-none tracking-[-0.045em] md:px-8"
      >
        TraceChain
      </p>
    </footer>
  );
}
