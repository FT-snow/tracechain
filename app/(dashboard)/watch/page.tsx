"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AddressForm, { type ChainChoice } from "@/components/app/AddressForm";
import { Address, Empty, PageHeader, Panel, SourceTag } from "@/components/app/ui";
import { chainCode, chainName, detectChainCode, type ChainCode } from "@/lib/chains";
import { DEFAULT_POLL_SECONDS, POLL_KEY, validPoll } from "@/lib/client/settings";
import { readStored, useStored, writeStored } from "@/lib/client/storage";
import { fetchTrace } from "@/lib/client/trace";
import {
  ALERTS_KEY,
  NO_ALERTS,
  NO_RESULTS,
  NO_WATCHED,
  RESULTS_KEY,
  WATCH_KEY,
  nextResult,
  watchKey,
  type CheckResult,
  type Watched,
} from "@/lib/client/watch";
import { timeAgo } from "@/lib/utils";

function save(w: Watched, result: CheckResult, message: string | null) {
  // the wallet may have been removed while its check was running
  if (!readStored(WATCH_KEY, NO_WATCHED).some((x) => watchKey(x) === watchKey(w))) return;
  writeStored(RESULTS_KEY, { ...readStored(RESULTS_KEY, NO_RESULTS), [watchKey(w)]: result });
  if (message)
    writeStored(
      ALERTS_KEY,
      [
        { id: crypto.randomUUID(), address: w.address, message, at: Date.now() },
        ...readStored(ALERTS_KEY, NO_ALERTS),
      ].slice(0, 100)
    );
}

async function check(w: Watched) {
  const prev = readStored(RESULTS_KEY, NO_RESULTS)[watchKey(w)];
  try {
    const t = await fetchTrace(w.address, chainCode(w.chain));
    const { result, message } = nextResult(prev, t, Date.now());
    save(w, result, message);
  } catch {
    save(
      w,
      {
        risk: null,
        source: "error",
        hops: 0,
        exchange: null,
        lastChecked: Date.now(),
        failed: true,
        route: prev?.route,
      },
      null
    );
  }
}

export default function WatchPage() {
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<ChainChoice>("AUTO");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState<string | null>(null);
  const [watched, setWatched] = useStored(WATCH_KEY, NO_WATCHED);
  const [results] = useStored(RESULTS_KEY, NO_RESULTS);
  const [alerts, setAlerts] = useStored(ALERTS_KEY, NO_ALERTS);
  const [storedPoll] = useStored(POLL_KEY, DEFAULT_POLL_SECONDS);
  const seconds = validPoll(storedPoll);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [, tick] = useState(0);

  // one request at a time: the free data sources limit how often they can be asked
  const enqueue = useCallback((list: Watched[]) => {
    for (const w of list) {
      queue.current = queue.current.then(async () => {
        setChecking(watchKey(w));
        await check(w);
        setChecking(null);
      });
    }
  }, []);

  const add = useCallback(
    (a: string, c: ChainCode): boolean => {
      const list = readStored(WATCH_KEY, NO_WATCHED);
      const w = { address: a, chain: c, since: Date.now() };
      if (list.some((x) => watchKey(x) === watchKey(w))) return false;
      setWatched([...list, w]);
      enqueue([w]);
      return true;
    },
    [enqueue, setWatched]
  );

  useEffect(() => {
    const start = setTimeout(() => {
      const existing = readStored(WATCH_KEY, NO_WATCHED);
      const q = new URLSearchParams(window.location.search);
      const a = q.get("address")?.trim() ?? "";
      const format = detectChainCode(a);
      enqueue(existing);
      if (format) add(a, chainCode(q.get("chain") ?? "") ?? format);
      if (a) window.history.replaceState(null, "", "/watch");
    }, 0);
    const poll = setInterval(() => enqueue(readStored(WATCH_KEY, NO_WATCHED)), seconds * 1000);
    const clock = setInterval(() => tick((n) => n + 1), 15_000);
    return () => {
      clearTimeout(start);
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [seconds, enqueue, add]);

  const remove = (w: Watched) => {
    setWatched(watched.filter((x) => watchKey(x) !== watchKey(w)));
    const rest = { ...readStored(RESULTS_KEY, NO_RESULTS) };
    delete rest[watchKey(w)];
    writeStored(RESULTS_KEY, rest);
  };

  return (
    <>
      <PageHeader title="Live Watch">
        {`Traces each wallet again every ${seconds} seconds and records an alert when its live route changes. Checks run only while this page is open.`}
      </PageHeader>

      <AddressForm
        label="Wallet to watch"
        button="Watch wallet"
        value={address}
        onChange={setAddress}
        chain={chain}
        onChain={setChain}
        error={error}
        onError={setError}
        onSubmit={(a, c) => {
          if (add(a, c)) setAddress("");
          else setError("You are already watching this wallet.");
        }}
      />

      <Panel title="Wallets on watch" aside={watched.length ? `${watched.length} on this device` : undefined}>
        {watched.length === 0 ? (
          <Empty title="No wallets on watch">
            Add a wallet above, or choose Watch wallet on a trace result.
          </Empty>
        ) : (
          <ul className="-my-4 divide-y">
            {watched.map((w) => {
              const r = results[watchKey(w)];
              const busy = checking === watchKey(w);
              return (
                <li
                  key={watchKey(w)}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 text-sm md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_7rem_auto]"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/trace?address=${encodeURIComponent(w.address)}&chain=${w.chain}`}
                      className="link"
                    >
                      <Address value={w.address} />
                    </Link>
                    <p className="mt-1 text-text-muted">
                      {chainName(w.chain)}, since {new Date(w.since).toISOString().slice(0, 10)}
                    </p>
                  </div>
                  <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                    {!r ? (
                      <p className="text-text-secondary">{busy ? "First check running…" : "Waiting for first check"}</p>
                    ) : r.failed ? (
                      <p className="text-risk-hi">Last check failed. It will be tried again.</p>
                    ) : (
                      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <SourceTag source={r.source} />
                        <span>
                          {r.exchange
                            ? `${r.source === "live" ? "Reached" : "Simulated route to"} ${r.exchange}`
                            : "No exchange named"}
                          , {r.hops}{" "}
                          {r.hops === 1 ? "hop" : "hops"}, risk {r.risk}
                        </span>
                      </p>
                    )}
                  </div>
                  <p className="num col-start-1 text-text-muted md:col-start-auto md:text-right">
                    {busy && r ? "Checking…" : r ? timeAgo(r.lastChecked) : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => remove(w)}
                    className="btn btn-ghost col-start-2 row-start-1 md:col-start-auto md:row-start-auto"
                    aria-label={`Stop watching ${w.address}`}
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel
        title="Alerts"
        aside={
          alerts.length > 0 && (
            <button type="button" className="link" onClick={() => setAlerts([])}>
              Clear alerts
            </button>
          )
        }
      >
        {alerts.length === 0 ? (
          <Empty title="No alerts">
            An alert appears here when two live checks of the same wallet give different
            transactions. Simulated results never raise one.
          </Empty>
        ) : (
          <ul className="-my-3 divide-y">
            {alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3 text-sm">
                <span>{a.message}</span>
                <span className="text-text-muted">
                  <Address value={a.address} /> · {timeAgo(a.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
