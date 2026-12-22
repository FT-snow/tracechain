import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5">
      <h1 className="display text-6xl">The trail ends here.</h1>
      <p className="mt-5 text-lg text-text-secondary">There is no page at this address.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">
          Go to the home page
        </Link>
        <Link href="/trace" className="btn btn-ghost">
          Trace a wallet
        </Link>
      </div>
    </main>
  );
}
