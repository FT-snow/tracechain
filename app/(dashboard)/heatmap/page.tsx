"use client";

import Link from "next/link";
import HorizontalBarChart from "@/components/charts/HorizontalBarChart";
import { Address, Empty, PageHeader, Panel, SampleNotice } from "@/components/app/ui";
import { demoCorrelations, demoHeatmap } from "@/lib/data";
import { useStored } from "@/lib/client/storage";
import { HISTORY_KEY, NO_HISTORY, type HistoryEntry } from "@/lib/client/trace";

export default function HeatmapPage() {
  const [history] = useStored(HISTORY_KEY, NO_HISTORY);
  const sorted = [...demoHeatmap].sort((a, b) => b.count - a.count);
  const total = demoHeatmap.reduce((s, d) => s + d.count, 0);

  const groups = new Map<string, HistoryEntry[]>();
  for (const h of history) {
    if (h.source !== "live" || !h.depositAddress) continue;
    groups.set(h.depositAddress, [...(groups.get(h.depositAddress) ?? []), h]);
  }
  const shared = [...groups].filter(([, list]) => list.length > 1);

  return (
    <>
      <PageHeader title="Heat Map">
        Complaint volume by district, and wallets that different cases have in common.
      </PageHeader>

      <Panel title="Shared exchange wallets in your traces" aside="From live traces on this device">
        {shared.length === 0 ? (
          <Empty title="No shared wallet yet">
            When two of your live traces end at the same exchange wallet, both appear here together.
          </Empty>
        ) : (
          <ul className="-my-4 divide-y">
            {shared.map(([deposit, list]) => (
              <li key={deposit} className="py-4 text-sm">
                <p className="font-medium">
                  {list.length} traces end at {list[0].exchange} wallet <Address value={deposit} />
                </p>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                  {list.map((h) => (
                    <li key={h.address}>
                      <Link
                        className="link"
                        href={`/trace?address=${encodeURIComponent(h.address)}&chain=${h.chain}`}
                      >
                        <Address value={h.address} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <SampleNotice>
        The district figures and case links below are placeholders that show the layout. No complaint
        feed is connected.
      </SampleNotice>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Complaints by district (sample)" aside={<span className="num">{total} in total</span>}>
          <HorizontalBarChart
            data={sorted.map((d) => ({ label: d.district, value: d.count, severity: d.severity }))}
            valueLabel="complaints"
          />
        </Panel>

        <Panel title="Linked cases (sample)">
          <ul className="-my-4 divide-y">
            {demoCorrelations.map((c) => (
              <li key={c.id} className="py-4 text-sm">
                <p className="font-medium">{c.note}</p>
                <dl className="mt-2 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-1">
                  <dt className="text-text-secondary">Wallet</dt>
                  <dd>
                    {c.walletCluster.map((w) => (
                      <Address key={w} value={w} className="block" />
                    ))}
                  </dd>
                  <dt className="text-text-secondary">Cases</dt>
                  <dd className="num">{c.caseIds.map((id) => id.replace("case_", "")).join(", ")}</dd>
                  <dt className="text-text-secondary">Strength</dt>
                  <dd className="num">{c.strength} of 100</dd>
                </dl>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
