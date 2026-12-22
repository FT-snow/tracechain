"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { Address, Empty, Notice, PageHeader, Panel } from "@/components/app/ui";
import { explorerTx } from "@/lib/chains";
import { isAbort, postJson } from "@/lib/client/trace";
import { formatTime } from "@/lib/utils";

interface NftTransfer {
  collection: string;
  symbol: string;
  tokenId: string;
  standard: string;
  from: string;
  to: string;
  txHash: string;
  timestamp: number;
  toExchange: string | null;
}

interface NftResponse {
  address: string;
  source: string;
  transfers: NftTransfer[];
  summary: { received: number; sent: number; flagged: number; collections: number };
}

const PAGE = 25;

export default function NftPage() {
  const id = useId();
  const [input, setInput] = useState("");
  const [data, setData] = useState<NftResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const lookup = async (e: FormEvent) => {
    e.preventDefault();
    const address = input.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setError("Enter an Ethereum address: 0x followed by 40 characters (0-9, a-f).");
      return;
    }
    setError(null);
    setFailure(null);
    setData(null);
    setLimit(PAGE);
    setLoading(true);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      setData(await postJson<NftResponse>("/api/nft", { address }, ctl.signal));
    } catch (err) {
      if (!isAbort(err)) setFailure(err instanceof Error ? err.message : "The lookup failed.");
    } finally {
      setLoading(false);
    }
  };

  const flagged = data?.transfers.filter((t) => t.toExchange) ?? [];
  const ordered = data ? [...flagged, ...data.transfers.filter((t) => !t.toExchange)] : [];

  return (
    <>
      <PageHeader title="NFTs">
        NFT transfers in and out of an Ethereum wallet. A transfer to a listed exchange wallet is
        marked and shown first.
      </PageHeader>

      <form onSubmit={lookup} noValidate>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
          Ethereum wallet
        </label>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <input
            id={id}
            className="field mono"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            placeholder="0x…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={`${id}-msg`}
          />
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Looking up…" : "Find NFT transfers"}
          </button>
        </div>
        <p
          id={`${id}-msg`}
          role={error ? "alert" : undefined}
          className={`mt-2 min-h-5 text-sm ${error ? "text-risk-hi" : "text-text-muted"}`}
        >
          {error ?? "Other blockchains are not covered."}
        </p>
      </form>

      {failure && (
        <Notice tone="error" title="The lookup did not finish">
          {failure}
        </Notice>
      )}

      {loading && (
        <Panel title="Reading NFT transfers">
          <div className="space-y-4" role="status" aria-label="Loading transfers">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-5 w-full" />
            ))}
          </div>
        </Panel>
      )}

      {data && data.transfers.length === 0 && (
        <Empty title="No NFT transfers found">
          Blockscout lists no ERC-721 or ERC-1155 transfers for this wallet.
        </Empty>
      )}

      {data && data.transfers.length > 0 && (
        <>
          <dl className="card grid grid-cols-2 gap-y-5 p-5 md:grid-cols-4 md:p-6">
            {[
              ["Sent to a listed exchange", data.summary.flagged],
              ["Received", data.summary.received],
              ["Sent", data.summary.sent],
              ["Collections", data.summary.collections],
            ].map(([label, v]) => (
              <div key={label} className="flex flex-col pr-4">
                <dt className="order-2 mt-1 text-sm text-text-secondary">{label}</dt>
                <dd className="num order-1 text-2xl font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          <Panel title="Transfers" aside="Live, from Blockscout. Most recent page only.">
            <ul className="-my-3.5 divide-y">
              {ordered.slice(0, limit).map((t, i) => (
                <li
                  key={`${t.txHash}-${t.tokenId}-${i}`}
                  className="grid gap-x-5 gap-y-1 py-3.5 text-sm md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-baseline"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium" title={t.collection}>
                      {t.collection}
                    </p>
                    <p className="truncate text-text-muted" title={t.tokenId}>
                      #{t.tokenId}, {t.standard}
                    </p>
                  </div>
                  <div>
                    <Address value={t.from} /> <span className="text-text-muted">to</span>{" "}
                    <Address value={t.to} />
                    {t.toExchange && <p className="text-risk-hi">Reached {t.toExchange}</p>}
                  </div>
                  <span className="num text-text-secondary">{formatTime(t.timestamp)}</span>
                  <a
                    href={explorerTx("ETH", t.txHash) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link inline-flex items-center gap-1 justify-self-start"
                  >
                    Transaction
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only">opens in a new tab</span>
                  </a>
                </li>
              ))}
            </ul>
            {ordered.length > limit && (
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE)}
                className="btn btn-ghost mt-6"
              >
                Show {Math.min(PAGE, ordered.length - limit)} more of {ordered.length}
              </button>
            )}
          </Panel>
        </>
      )}

      {!data && !loading && !failure && (
        <Empty title="No wallet looked up yet">
          Useful when a suspect turned stolen money into NFTs: the list shows where each one went.
        </Empty>
      )}
    </>
  );
}
