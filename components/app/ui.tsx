"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, shortenAddress } from "@/lib/utils";

export function PageHeader({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} · TraceChain`;
  }, [title]);
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-[1.625rem] md:text-[2rem]">{title}</h1>
        {children && <p className="mt-2 max-w-[68ch] text-text-secondary">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({
  title,
  aside,
  children,
  className,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card p-5 md:p-6", className)}>
      {title && (
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-base font-medium">{title}</h2>
          {aside && <div className="text-sm text-text-secondary">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  error: "bg-[#2b1312] text-[#ffb4b1]",
  warning: "bg-[#2b1d06] text-[#ffc978]",
  info: "bg-surface-2 text-text-secondary",
};

export function Notice({
  tone,
  title,
  children,
  action,
}: {
  tone: keyof typeof TONES;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[10px] px-5 py-4 text-sm",
        TONES[tone]
      )}
    >
      <div className="max-w-[78ch]">
        {title && <p className="font-medium text-text-primary">{title}</p>}
        {children && <div className={title ? "mt-1" : undefined}>{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function SampleNotice({ children }: { children: ReactNode }) {
  return (
    <Notice tone="warning" title="Sample data">
      {children}
    </Notice>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-dashed border-border px-5 py-8">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 max-w-[62ch] text-sm text-text-secondary">{children}</div>}
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("done");
        } catch {
          setState("failed");
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), 2000);
      }}
    >
      <span aria-live="polite">
        {state === "done" ? "Copied" : state === "failed" ? "Copy failed" : label}
      </span>
    </button>
  );
}

export function SourceTag({ source }: { source: string }) {
  const live = source === "live";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium",
        live ? "bg-surface-3 text-text-primary" : "bg-[#2b1d06] text-[#ffc978]"
      )}
    >
      {live ? "Live" : "Simulated"}
    </span>
  );
}

export function Address({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn("mono whitespace-nowrap text-sm", className)} title={value}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{shortenAddress(value, 8, 6)}</span>
    </span>
  );
}
