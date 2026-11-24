import Image from "next/image";
import Link from "next/link";
import { loadCatalog } from "@/lib/catalog/load";
import { departments, formatMoney } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;

export default async function HomePage() {
  await live();
  const products = await loadCatalog();
  const arrivals = [...products].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 4);

  return (
    <main>
      <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-8 sm:px-6">
        <h1 className="sr-only">DREAM AFRICAN STORE</h1>
        <div className="flex w-full flex-col items-center">
          <nav aria-label="Departments">
            <ul className="flex flex-wrap items-center justify-center">
              {departments.map((department, index) => (
                <li key={department.slug} className="flex items-center">
                  {index > 0 ? (
                    <span aria-hidden="true" className="px-1.5 text-sm text-plum sm:px-2">
                      ♥
                    </span>
                  ) : null}
                  <Link href={department.href} className="font-script text-2xl text-plum hover:text-plum-deep sm:text-3xl">
                    {department.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link href="/shop" className="mt-5 inline-flex bg-plum px-6 py-3 text-sm text-ivory">
            Shop fashion
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-4xl">New in fashion</h2>
          <Link href="/shop?sort=newest" className="text-sm text-plum underline">
            Shop all
          </Link>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4">
          {arrivals.map((product) => {
            const image = product.images[0];
            const price = Math.min(...product.variants.map((variant) => variant.pricePesewas));
            return (
              <li key={product.id}>
                <Link href={`/products/${product.slug}`} className="block">
                  <div className="relative aspect-[3/4] bg-rose">
                    {image ? (
                      <Image src={`/media/${image.id}`} alt={image.alt} fill sizes="(min-width: 768px) 22vw, 50vw" className="object-cover" />
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-serif text-2xl leading-tight">{product.name}</h3>
                  <p className="mt-1 text-sm">{formatMoney(price)}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
