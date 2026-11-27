"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { BAG_EVENT, readBag } from "@/lib/bag";
import type { Department } from "@/lib/format";

export function HeaderBar({ departments }: { departments: Department[] }) {
  const [count, setCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuId = useId();
  const searchId = useId();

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
    <header className="sticky top-0 z-30">
      <p className="bg-brand-ink px-4 py-2 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        Shipping across the United States | Guest checkout
      </p>
      <div className="border-b border-gold/30 bg-surface/95 backdrop-blur">
        <div className="relative mx-auto flex h-[4.5rem] max-w-6xl items-center px-3 sm:px-6">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center text-ink lg:hidden"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => {
              setMenuOpen((open) => !open);
              setSearchOpen(false);
            }}
          >
            <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            <MenuIcon />
          </button>

          <nav className="absolute left-6 hidden items-center gap-6 text-sm font-medium text-ink lg:flex" aria-label="Departments">
            {departments.map((department) => (
              <Link key={department.slug} href={department.href} className="transition hover:text-brand">
                {department.label}
              </Link>
            ))}
            <Link href="/shipping" className="transition hover:text-brand">
              Shipping
            </Link>
          </nav>

          <Link href="/" className="absolute left-1/2 -translate-x-1/2" aria-label="DREAM AFRICAN STORE">
            <Image
              src="/brand/mark.jpg"
              alt=""
              width={1024}
              height={1024}
              priority
              className="h-12 w-12 rounded-full object-cover ring-2 ring-gold/70 ring-offset-2 ring-offset-surface sm:h-14 sm:w-14"
            />
          </Link>

          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center text-ink lg:hidden"
              aria-expanded={searchOpen}
              aria-controls={searchId}
              onClick={() => {
                setSearchOpen((open) => !open);
                setMenuOpen(false);
              }}
            >
              <span className="sr-only">{searchOpen ? "Close search" : "Open search"}</span>
              <SearchIcon className="h-5 w-5" />
            </button>
            <form action="/shop" role="search" className="hidden lg:block">
              <label className="relative block">
                <span className="sr-only">Search products</span>
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  name="q"
                  type="search"
                  placeholder="Search products..."
                  className="h-10 w-52 rounded-full border border-line bg-canvas pr-4 pl-9 text-sm text-ink placeholder:text-muted xl:w-60"
                />
              </label>
            </form>
            <Link
              href="/bag"
              className="relative inline-flex h-10 w-10 items-center justify-center text-ink"
              aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
            >
              <BagIcon />
              {count > 0 ? (
                <span className="absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>

        {searchOpen ? (
          <form id={searchId} action="/shop" role="search" className="border-t border-line px-3 py-2 lg:hidden">
            <label className="block">
              <span className="sr-only">Search products</span>
              <input
                name="q"
                type="search"
                placeholder="Search products..."
                autoFocus
                className="h-10 w-full rounded-full border border-line bg-canvas px-4 text-sm text-ink placeholder:text-muted"
              />
            </label>
          </form>
        ) : null}

        {menuOpen ? (
          <nav id={menuId} aria-label="Departments" className="border-t border-line px-4 py-2 lg:hidden">
            <ul>
              {departments.map((department) => (
                <li key={department.slug}>
                  <Link
                    href={department.href}
                    className="block py-3 text-base font-medium text-ink"
                    onClick={() => setMenuOpen(false)}
                  >
                    {department.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shipping" className="block py-3 text-base font-medium text-ink" onClick={() => setMenuOpen(false)}>
                  Shipping and pickup
                </Link>
              </li>
              <li>
                <Link href="/contact" className="block py-3 text-base font-medium text-ink" onClick={() => setMenuOpen(false)}>
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="block py-3 text-base font-medium text-ink" onClick={() => setMenuOpen(false)}>
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="block py-3 text-base font-medium text-ink" onClick={() => setMenuOpen(false)}>
                  Terms
                </Link>
              </li>
            </ul>
          </nav>
        ) : null}
      </div>
    </header>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16.5 20 20.5" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M6.5 8h11l-.7 11.2a1 1 0 0 1-1 .8H8.2a1 1 0 0 1-1-.8L6.5 8Z" />
      <path d="M9 8V6.8A3 3 0 0 1 12 3.8 3 3 0 0 1 15 6.8V8" strokeLinecap="round" />
    </svg>
  );
}
