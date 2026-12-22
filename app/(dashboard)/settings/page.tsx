"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { CopyButton, PageHeader } from "@/components/app/ui";
import { CHAINS, CHAIN_CODES } from "@/lib/chains";
import {
  ALL_CHAINS_ON,
  API_BASE_KEY,
  CHAINS_KEY,
  DEFAULT_POLL_SECONDS,
  MIN_POLL_SECONDS,
  POLL_KEY,
  enabledChains,
} from "@/lib/client/settings";
import { useStored } from "@/lib/client/storage";

const noop = () => () => {};

export default function SettingsPage() {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const [storedBase, setBase] = useStored(API_BASE_KEY, "");
  const [storedPoll, setPoll] = useStored(POLL_KEY, DEFAULT_POLL_SECONDS);
  const [storedChains, setChains] = useStored(CHAINS_KEY, ALL_CHAINS_ON);
  const [draft, setDraft] = useState<{ base?: string; poll?: string; chains?: Record<string, boolean> }>({});
  const [errors, setErrors] = useState<{ base?: string; poll?: string; chains?: string }>({});
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");

  const base = draft.base ?? (storedBase || origin);
  const poll = draft.poll ?? String(storedPoll);
  const chains = draft.chains ?? storedChains;
  const command = `TRACECHAIN_URL=${base} bun run cli trace <address>`;

  const edit = (d: typeof draft) => {
    setDraft({ ...draft, ...d });
    setErrors({});
    setStatus("idle");
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const seconds = Number(poll);
    if (!Number.isInteger(seconds) || seconds < MIN_POLL_SECONDS || seconds > 3600)
      next.poll = `Enter a whole number from ${MIN_POLL_SECONDS} to 3600.`;
    if (!/^https?:\/\/[^\s"'`$;|&<>]+$/.test(base)) next.base = "Enter a full address, starting with http:// or https://.";
    if (enabledChains(chains).length === 0) next.chains = "Keep at least one blockchain on.";
    setErrors(next);
    if (Object.keys(next).length) return setStatus("idle");
    const ok = setPoll(seconds) && setBase(base === origin ? "" : base) && setChains(chains);
    if (ok) setDraft({});
    setStatus(ok ? "saved" : "failed");
  };

  return (
    <>
      <PageHeader title="Settings">Saved in this browser. Other devices keep their own.</PageHeader>

      <form onSubmit={save} noValidate className="space-y-6">
        <Section title="Blockchains" text="The ones you switch off disappear from the wallet fields and cannot be traced from this browser.">
          <fieldset>
            <legend className="sr-only">Blockchains to trace</legend>
            <div className="grid gap-x-6 sm:grid-cols-2">
              {CHAIN_CODES.map((c) => (
                <label key={c} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[#f5f5f5]"
                    checked={chains[c] !== false}
                    onChange={(e) => edit({ chains: { ...chains, [c]: e.target.checked } })}
                  />
                  {CHAINS[c].name}
                </label>
              ))}
            </div>
            <FieldError id="chains-e">{errors.chains}</FieldError>
          </fieldset>
        </Section>

        <Section title="Live Watch" text="A shorter gap finds a change sooner but uses up the free data sources faster.">
          <label htmlFor="poll" className="mb-1.5 block text-sm font-medium">
            Seconds between checks
          </label>
          <input
            id="poll"
            className="field num max-w-40"
            inputMode="numeric"
            value={poll}
            onChange={(e) => edit({ poll: e.target.value })}
            aria-invalid={!!errors.poll}
            aria-describedby="poll-e"
          />
          <FieldError id="poll-e">{errors.poll}</FieldError>
        </Section>

        <Section title="Command line" text="The same tracing engine, from a terminal in the project folder. This address only changes the command shown here.">
          <label htmlFor="base" className="mb-1.5 block text-sm font-medium">
            Server address
          </label>
          <input
            id="base"
            className="field mono"
            type="url"
            value={base}
            onChange={(e) => edit({ base: e.target.value.trim() })}
            aria-invalid={!!errors.base}
            aria-describedby="base-e"
          />
          <FieldError id="base-e">{errors.base}</FieldError>
          <pre className="mono mt-4 whitespace-pre-wrap break-all rounded-md bg-surface-2 p-4 text-sm">{command}</pre>
          <div className="mt-3">
            <CopyButton text={command} label="Copy command" />
          </div>
        </Section>

        <div className="flex items-center gap-4">
          <button type="submit" className="btn btn-primary">
            Save settings
          </button>
          <span aria-live="polite" className="text-sm">
            {status === "saved" && <span className="text-risk-low">Saved</span>}
            {status === "failed" && (
              <span className="text-risk-hi">Not saved. This browser is blocking storage.</span>
            )}
          </span>
        </div>
      </form>
    </>
  );
}

function Section({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="md:pt-5">
        <h2 className="text-base font-medium">{title}</h2>
        <p className="mt-1 max-w-[42ch] text-sm text-text-secondary">{text}</p>
      </div>
      <div className="card p-5">{children}</div>
    </section>
  );
}

function FieldError({ id, children }: { id: string; children?: string }) {
  return (
    <p id={id} role={children ? "alert" : undefined} className={children ? "mt-2 text-sm text-risk-hi" : "hidden"}>
      {children}
    </p>
  );
}
