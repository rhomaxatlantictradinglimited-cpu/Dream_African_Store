"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BAG_EVENT, readBag } from "@/lib/bag";

export function SiteHeader() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(readBag().reduce((sum, line) => sum + line.quantity, 0));
    sync();
    window.addEventListener(BAG_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(BAG_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <Image
            src="/brand/mark.jpg"
            alt="DREAM AFRICAN STORE"
            width={1024}
            height={1024}
            priority
            className="h-12 w-12"
          />
        </Link>
        <nav className="flex shrink-0 items-center gap-5 text-sm" aria-label="Shop">
          <Link href="/shop" className="hover:text-plum">
            Shop
          </Link>
          <Link href="/bag" className="hover:text-plum">
            Bag{count > 0 ? <span className="ml-1 text-muted">({count})</span> : null}
          </Link>
        </nav>
      </div>
    </header>
  );
}
