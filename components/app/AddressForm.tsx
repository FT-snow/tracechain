"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import { CHAINS, addressProblem, detectChainCode, type ChainCode } from "@/lib/chains";
import { ALL_CHAINS_ON, CHAINS_KEY, enabledChains } from "@/lib/client/settings";
import { useStored } from "@/lib/client/storage";

export type ChainChoice = ChainCode | "AUTO";

/** The one wallet field used by Trace, Reports, Watch and the dashboard. */
export default function AddressForm({
  label,
  button,
  value,
  onChange,
  chain,
  onChain,
  onSubmit,
  busy = false,
  busyLabel,
  onCancel,
  error,
  onError,
  hint,
}: {
  label: string;
  button: string;
  value: string;
  onChange: (v: string) => void;
  chain: ChainChoice;
  onChain: (c: ChainChoice) => void;
  onSubmit: (address: string, chain: ChainCode) => void;
  busy?: boolean;
  busyLabel?: string;
  onCancel?: () => void;
  error: string | null;
  onError: (e: string | null) => void;
  hint?: ReactNode;
}) {
  const id = useId();
  const [map] = useStored(CHAINS_KEY, ALL_CHAINS_ON);
  const chains = enabledChains(map);
  const detected = detectChainCode(value.trim());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const address = value.trim();
    const problem = addressProblem(address);
    if (problem) return onError(problem);
    const format = detectChainCode(address)!;
    const target = chain === "AUTO" ? format : chain;
    if (target !== format && !(target === "BSC" && format === "ETH"))
      return onError(`This is a ${CHAINS[format].name} address, but ${CHAINS[target].name} is selected.`);
    if (!chains.includes(target))
      return onError(`${CHAINS[target].name} is switched off in Settings.`);
    onError(null);
    onSubmit(address, target);
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem_auto] md:items-end">
        <div>
          <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
            {label}
          </label>
          <input
            id={id}
            className="field mono"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (error) onError(null);
            }}
            placeholder="0x…, bc1…, 1…, 3… or T…"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={`${id}-msg`}
          />
        </div>
        <div>
          <label htmlFor={`${id}-c`} className="mb-1.5 block text-sm font-medium">
            Blockchain
          </label>
          <select
            id={`${id}-c`}
            className="field"
            value={chain}
            onChange={(e) => {
              onChain(e.target.value as ChainChoice);
              if (error) onError(null);
            }}
          >
            <option value="AUTO">Detect from address</option>
            {chains.map((c) => (
              <option key={c} value={c}>
                {CHAINS[c].name}
              </option>
            ))}
          </select>
        </div>
        {busy && onCancel ? (
          <button type="button" onClick={onCancel} className="btn btn-ghost">
            Cancel
          </button>
        ) : (
          <button type="submit" disabled={busy} className="btn btn-primary">
            {busy ? (busyLabel ?? "Working…") : button}
          </button>
        )}
      </div>
      <p
        id={`${id}-msg`}
        role={error ? "alert" : undefined}
        className={`mt-2 min-h-5 text-sm ${error ? "text-risk-hi" : "text-text-muted"}`}
      >
        {error ??
          (detected
            ? chain === "AUTO" && detected === "ETH"
              ? "Ethereum address. BNB Smart Chain uses the same format, so choose it if the money moved there."
              : `${CHAINS[detected].name} address.`
            : hint)}
      </p>
    </form>
  );
}
