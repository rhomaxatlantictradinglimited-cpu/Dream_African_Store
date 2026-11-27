import Link from "next/link";
import type { Department } from "@/lib/format";

export function DepartmentStrip({
  departments,
  activeSlug,
}: {
  departments: Department[];
  activeSlug?: string | null;
}) {
  return (
    <nav aria-label="Shop departments" className="-mx-1 overflow-x-auto">
      <ul className="flex w-max gap-2 px-1 pb-1">
        <li>
          <Link
            href="/shop"
            className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold transition ${
              !activeSlug
                ? "bg-brand text-white shadow-sm shadow-brand/20"
                : "border border-gold/35 bg-white text-ink hover:border-brand hover:text-brand"
            }`}
          >
            All
          </Link>
        </li>
        {departments.map((department) => {
          const active = department.slug === activeSlug;
          return (
            <li key={department.slug}>
              <Link
                href={department.href}
                className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-brand text-white shadow-sm shadow-brand/20"
                    : "border border-gold/35 bg-white text-ink hover:border-brand hover:text-brand"
                }`}
              >
                {department.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
