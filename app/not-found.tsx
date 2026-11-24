import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <h1 className="font-serif text-5xl">This page is not available</h1>
      <p className="mt-4 text-muted">The piece or page may have moved.</p>
      <Link href="/shop" className="mt-8 inline-flex bg-plum px-6 py-3 text-sm text-ivory">
        Shop the collection
      </Link>
    </main>
  );
}
