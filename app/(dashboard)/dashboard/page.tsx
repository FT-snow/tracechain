"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AddressForm, { type ChainChoice } from "@/components/app/AddressForm";
import { Address, Empty, PageHeader, Panel, SourceTag } from "@/components/app/ui";
import { chainName } from "@/lib/chains";
import { NO_REPORTS, REPORTS_KEY } from "@/lib/client/reports";
import { useStored } from "@/lib/client/storage";
import { HISTORY_KEY, NO_HISTORY } from "@/lib/client/trace";
import { ALERTS_KEY, NO_ALERTS, NO_WATCHED, WATCH_KEY } from "@/lib/client/watch";
import { timeAgo } from "@/lib/utils";



export default function DashboardHome() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<ChainChoice>("AUTO");
  const [error, setError] = useState<string | null>(null);
  const [history] = useStored(HISTORY_KEY, NO_HISTORY);
  const [watched] = useStored(WATCH_KEY, NO_WATCHED);
  const [alerts] = useStored(ALERTS_KEY, NO_ALERTS);
  const [reports] = useStored(REPORTS_KEY, NO_REPORTS);

  const reached = history.filter((h) => h.exchange && h.source === "live").length;
  const figures = [
    { label: "Wallets traced", value: history.length, href: "/trace" },
    { label: "Live traces that reached an exchange", value: reached, href: "/trace" },
    { label: "Wallets on watch", value: watched.length, href: "/watch" },
    { label: "Reports saved", value: reports.length, href: "/reports" },
  ];

  return (
    <>
      <PageHeader title="Dashboard">
        Your work on this device. Traces, watches and reports are stored in this browser only.
      </PageHeader>

      <Panel>
        <AddressForm
          label="Wallet address from the complaint"
          button="Trace wallet"
          value={address}
          onChange={setAddress}
          chain={chain}
          onChain={setChain}
          error={error}
          onError={setError}
          hint="Bitcoin, Ethereum, BNB Smart Chain and Tron."
          onSubmit={(a, c) => router.push(`/trace?address=${encodeURIComponent(a)}&chain=${c}`)}
        />
      </Panel>

      <dl className="card grid grid-cols-2 gap-y-7 p-5 md:p-6 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="min-w-0 pr-4">
            <Link href={f.href} className="group flex flex-col">
              <dt className="order-2 mt-1.5 text-sm text-text-secondary transition-colors group-hover:text-text-primary">
                {f.label}
              </dt>
              <dd className="display num order-1 text-4xl md:text-[2.75rem]">{f.value}</dd>
            </Link>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Recent traces">
          {history.length === 0 ? (
            <Empty title="No traces yet">
              Paste the wallet address from a complaint above. The result is kept here so you can
              open it again.
            </Empty>
          ) : (
            <ul className="-my-3 divide-y">
              {history.slice(0, 6).map((h) => (
                <li key={h.address + h.chain}>
                  <Link
                    href={`/trace?address=${encodeURIComponent(h.address)}&chain=${h.chain}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3"
                  >
                    <Address value={h.address} className="group-hover:underline" />
                    <SourceTag source={h.source} />
                    <span className="text-sm text-text-secondary">
                      {h.exchange
                        ? `${h.source === "live" ? "Reached" : "Simulated route to"} ${h.exchange}`
                        : "No exchange named"}
                      {`, ${h.hops} ${h.hops === 1 ? "hop" : "hops"} on ${chainName(h.chain)}`}
                    </span>
                    <span className="num text-right text-sm text-text-muted">{timeAgo(h.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Watch alerts"
          aside={
            <Link href="/watch" className="link">
              Open Live Watch
            </Link>
          }
        >
          {alerts.length === 0 ? (
            <Empty title="No alerts">
              {watched.length === 0
                ? "Put a wallet on watch to be told when its live route changes."
                : "No change found on the wallets you watch."}
            </Empty>
          ) : (
            <ul className="-my-3 divide-y">
              {alerts.slice(0, 5).map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <p>{a.message}</p>
                  <p className="mt-1 text-text-muted">
                    <Address value={a.address} /> · {timeAgo(a.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
