import Link from "next/link";

const links = [
  { label: "How it works", href: "#how" },
  { label: "Check a trace", href: "#proof" },
  { label: "Limits", href: "#limits" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-bg">
      <nav
        aria-label="Main"
        className="flex h-16 items-center justify-between gap-6 px-4 md:px-8"
      >
        <Link href="/" className="display text-2xl">
          TraceChain
        </Link>
        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="py-2 text-text-secondary transition-colors hover:text-text-primary"
            >
              {l.label}
            </a>
          ))}
        </div>
        <Link href="/login" className="btn btn-ghost">
          Sign in
        </Link>
      </nav>
    </header>
  );
}
