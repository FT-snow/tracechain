"use client";

import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="card max-w-xl p-6" role="alert">
      <h1 className="display text-3xl">This page stopped working</h1>
      <p className="mt-3 text-text-secondary">
        Nothing saved on this device was changed. Try again, or reload if it happens twice.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary mt-6">
        Try again
      </button>
    </div>
  );
}
