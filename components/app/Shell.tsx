"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookCheck,
  ChartBarBig,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Route,
  Settings,
  SquareTerminal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  {
    group: "Investigate",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Trace", href: "/trace", icon: Route },
      { label: "NFTs", href: "/nft", icon: ImageIcon },
      { label: "Live Watch", href: "/watch", icon: Bell },
    ],
  },
  {
    group: "Evidence",
    items: [
      { label: "Reports", href: "/reports", icon: FileText },
      { label: "Provenance", href: "/provenance", icon: BookCheck },
      { label: "Heat Map", href: "/heatmap", icon: ChartBarBig },
    ],
  },
  {
    group: "Tools",
    items: [
      { label: "Terminal", href: "/terminal", icon: SquareTerminal },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="space-y-6">
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="px-3 text-xs text-text-muted">{g.group}</p>
          <ul className="mt-1.5 space-y-0.5">
            {g.items.map(({ label, href, icon: Icon }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors md:h-9",
                      active
                        ? "bg-surface-2 text-text-primary"
                        : "text-text-secondary hover:bg-surface hover:text-text-primary"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Account({ onSignOut }: { onSignOut: () => void }) {
  return (
    <button
      type="button"
      onClick={onSignOut}
      className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-sm text-text-secondary transition-colors hover:bg-surface hover:text-text-primary md:h-9"
    >
      <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
      Sign out
    </button>
  );
}

export default function Shell({
  children,
  onSignOut,
}: {
  children: ReactNode;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const current = NAV.flatMap((g) => g.items).find((i) => i.href === pathname)?.label ?? "TraceChain";

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const close = () => wide.matches && menu.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14.5rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="btn btn-primary fixed left-3 top-3 z-50 -translate-y-20 focus:translate-y-0"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r px-3 py-5 md:flex">
        <Link href="/" className="display mb-7 px-3 text-2xl">
          TraceChain
        </Link>
        <nav aria-label="Main" className="flex-1">
          <NavList pathname={pathname} />
        </nav>
        <Account onSignOut={onSignOut} />
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-bg pl-4 pr-1.5 md:hidden">
        <span className="text-base font-medium">{current}</span>
        <button
          type="button"
          onClick={() => {
            menu.current?.showModal();
            setOpen(true);
          }}
          aria-expanded={open}
          aria-label="Open menu"
          className="flex h-11 w-11 items-center justify-center"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <dialog
        ref={menu}
        onClose={() => setOpen(false)}
        aria-label="Menu"
        className="menu-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-text-primary"
      >
        <div className="flex min-h-full flex-col px-3 pb-6">
          <div className="flex h-14 items-center justify-between pl-1">
            <Link href="/" className="display text-2xl">
              TraceChain
            </Link>
            <button
              type="button"
              onClick={() => menu.current?.close()}
              aria-label="Close menu"
              className="-mr-1.5 flex h-11 w-11 items-center justify-center"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Main" className="mt-4 flex-1">
            <NavList pathname={pathname} onNavigate={() => menu.current?.close()} />
          </nav>
          <Account onSignOut={onSignOut} />
        </div>
      </dialog>

      <main id="content" tabIndex={-1} className="min-w-0 outline-none">
        <div className="mx-auto max-w-[76rem] space-y-6 px-4 py-6 md:px-8 md:py-9">{children}</div>
      </main>
    </div>
  );
}
