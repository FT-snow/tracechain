"use client";

import { useEffect, useState } from "react";
import { CopyButton, Notice, PageHeader, Panel } from "@/components/app/ui";
import { chainName } from "@/lib/chains";
import { apiHeaders } from "@/lib/client/trace";

interface DatasetInfo {
  version: number;
  sha256: string;
  count: number;
  chains: string[];
  entries: { address: string; chain: string; name: string; walletType: string }[];
}

const TYPES: Record<string, string> = { hot: "Hot wallet", cold: "Cold wallet", deposit: "Deposit wallet" };

export default function ProvenancePage() {
  const [data, setData] = useState<DatasetInfo | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctl = new AbortController();
    fetch("/api/dataset", { headers: apiHeaders(), signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: DatasetInfo) => setData(d))
      .catch(() => !ctl.signal.aborted && setError(true));
    return () => ctl.abort();
  }, [attempt]);

  const names = data ? new Set(data.entries.map((e) => e.name)).size : 0;

  return (
    <>
      <PageHeader title="Provenance">
        The exchange registry behind every match. A trace names an exchange only when a wallet
        equals an address in this list, on the same blockchain.
      </PageHeader>

      {error && (
        <Notice
          tone="error"
          title="The registry did not load"
          action={
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setError(false);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          }
        />
      )}

      {!data && !error && (
        <Panel title="Loading the registry">
          <div className="space-y-4" role="status" aria-label="Loading">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton h-5 w-full" />
            ))}
          </div>
        </Panel>
      )}

      {data && (
        <>
          <Panel
            title={`${data.count} wallets of ${names} exchanges`}
            aside={`${data.chains.map(chainName).join(", ")} only`}
          >
            <table className="w-full text-sm">
              <thead className="sr-only md:not-sr-only">
                <tr className="text-left text-text-secondary">
                  <th scope="col" className="pb-2 font-normal">Exchange</th>
                  <th scope="col" className="pb-2 font-normal">Type</th>
                  <th scope="col" className="pb-2 font-normal">Address</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.entries.map((e) => (
                  <tr
                    key={e.address + e.chain}
                    className="grid grid-cols-[1fr_auto] gap-y-1 py-3 md:table-row md:py-0"
                  >
                    <td className="font-medium md:w-40 md:py-3">{e.name}</td>
                    <td className="text-text-secondary md:w-40 md:py-3">
                      {TYPES[e.walletType] ?? e.walletType}
                    </td>
                    <td className="mono col-span-2 break-all md:py-3">{e.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Panel title="Registry fingerprint" aside={`Version ${data.version}`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="mono text-lg">{data.sha256}</p>
                <CopyButton text={data.sha256} />
              </div>
              <p className="mt-4 text-sm text-text-secondary">
                The first 16 characters of the list’s SHA-256 hash. Every report records it, so you
                can tell which version of the list a report used.
              </p>
            </Panel>
            <Panel title="Limits of this list">
              <ul className="list-disc space-y-2 pl-5 text-sm text-text-secondary">
                <li>
                  A wallet that is missing here is not cleared. The trace says “No exchange named”.
                </li>
                <li>
                  Entries do not yet carry a source link. Ask the exchange to confirm a wallet before
                  acting on a match.
                </li>
              </ul>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
