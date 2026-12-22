"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useConvexAuth, useAuthActions } from "@convex-dev/auth/react";
import Shell from "@/components/app/Shell";

const SLOW_MS = 8000;

export default function DashLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (isLoading || isAuthenticated) return;
    const here = window.location.pathname + window.location.search;
    router.replace(`/login?next=${encodeURIComponent(here)}`);
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isLoading) return;
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [isLoading]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5" role="status">
        <div className="max-w-sm">
          <p className="display text-3xl">TraceChain</p>
          <p className="mt-3 text-text-secondary">
            {isLoading ? "Checking your session…" : "Taking you to sign in…"}
          </p>
          {isLoading && slow && (
            <div className="mt-5">
              <p className="text-sm text-text-secondary">
                The sign-in service is slow to answer. Check your connection, then reload.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn btn-ghost mt-4"
              >
                Reload
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return <Shell onSignOut={() => void signOut()}>{children}</Shell>;
}
