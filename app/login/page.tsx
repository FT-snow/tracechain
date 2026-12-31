"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import MoneyTrail from "@/components/trace/MoneyTrail";
import { SAMPLE_TRACE } from "@/lib/data";

/** Only paths on this site: "//host" and "/\host" would leave it. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/(?![/\\])/.test(next) ? next : "/dashboard";
}

function explain(err: unknown, mode: "signIn" | "signUp") {
  const m = err instanceof Error ? err.message : "";
  if (/already exists/i.test(m)) return "This email already has an account. Sign in instead.";
  if (/TooManyFailedAttempts/i.test(m)) return "Too many failed attempts. Wait a few minutes and try again.";
  if (/Invalid password/i.test(m)) return "Use a password of at least 8 characters.";
  if (/network|failed to fetch|connection/i.test(m))
    return "Could not reach the sign-in service. Check your connection and try again.";
  return mode === "signIn"
    ? "The email or password is wrong, or there is no account for this email."
    : "The account was not created. The email may already be in use.";
}

export default function LoginPage() {
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = mode === "signUp";

  useEffect(() => {
    if (isAuthenticated) router.replace(nextPath());
  }, [isAuthenticated, router]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn("password", { flow: mode, email, password, redirectTo: "/dashboard" });
      router.push(nextPath());
    } catch (err) {
      setError(explain(err, mode));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 md:px-10">
        <Link href="/" className="display self-start text-2xl">
          TraceChain
        </Link>
        <div className="my-auto w-full max-w-md py-12 lg:mx-auto">
          <h1 className="display text-5xl">{isNew ? "Create an account" : "Sign in"}</h1>
          <p className="mt-3 text-text-secondary">
            {isNew
              ? "For investigating officers. You need an email and a password."
              : "Tracing, reports and watches are open to signed-in officers."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="field"
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-baseline justify-between text-sm">
                <label htmlFor="password" className="font-medium">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-pressed={show}
                  className="link text-text-secondary"
                >
                  {show ? "Hide password" : "Show password"}
                </button>
              </div>
              <input
                id="password"
                type={show ? "text" : "password"}
                autoComplete={isNew ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                aria-describedby={isNew ? "password-hint" : undefined}
                className="field"
              />
              {isNew && (
                <p id="password-hint" className="mt-2 text-sm text-text-muted">
                  At least 8 characters.
                </p>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-md bg-[#2b1312] px-4 py-3 text-sm text-[#ffb4b1]">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? "One moment…" : isNew ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-sm text-text-secondary">
            {isNew ? "Already have an account?" : "No account yet?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(isNew ? "signIn" : "signUp");
                setError(null);
              }}
              className="link text-text-primary"
            >
              {isNew ? "Sign in" : "Create one"}
            </button>
          </p>
        </div>
      </div>

      <aside className="hidden border-l bg-surface p-12 lg:flex lg:flex-col lg:justify-center" aria-label="Sample trace">
        <div className="mx-auto w-full max-w-sm">
          <MoneyTrail start={SAMPLE_TRACE.address} hops={SAMPLE_TRACE.hops} exchange={SAMPLE_TRACE.exchange} />
          <p className="mt-10 text-sm text-text-secondary">
            Sample trace. The wallets and transfers are made up.
          </p>
        </div>
      </aside>
    </main>
  );
}
