"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CHAINS, addressProblem, detectChainCode } from "@/lib/chains";

export default function TraceForm({ light = false }: { light?: boolean }) {
  const id = useId();
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const found = detectChainCode(value.trim());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const address = value.trim();
    const problem = addressProblem(address);
    if (problem) return setError(problem);
    router.push(`/trace?address=${encodeURIComponent(address)}`);
  };

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <label htmlFor={id} className="mb-2 block font-medium">
        Reported wallet address
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          placeholder="0x…, bc1…, 1…, 3… or T…"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={`${id}-m`}
          className={`field ${light ? "border-[#767676]! bg-white! text-black! placeholder:text-[#595959]!" : ""}`}
        />
        <button type="submit" className={`btn ${light ? "btn-dark" : "btn-primary"}`}>
          Trace this wallet
        </button>
      </div>
      <p
        id={`${id}-m`}
        role={error ? "alert" : undefined}
        className={`mt-2.5 min-h-6 ${
          error ? (light ? "text-[#b3100b]" : "text-risk-hi") : light ? "text-[#474747]" : "text-text-secondary"
        }`}
      >
        {error ??
          (found
            ? `${CHAINS[found].name} address. Sign in next to run the trace.`
            : "You need an account to run a trace.")}
      </p>
    </form>
  );
}
