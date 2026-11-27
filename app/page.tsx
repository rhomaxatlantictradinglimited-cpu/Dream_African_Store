import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { ghostOnDarkClass, primaryClass, eyebrowClass, sectionTitleClass, goldRuleClass } from "@/components/styles";
import { loadCatalog, loadCollections, type CatalogProduct } from "@/lib/catalog/load";
import { formatMoney, visibleDepartments, type Department } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;

const categoryLooks: Record<string, { badge: string; gradient: string }> = {
  clothes: { badge: "Top sellers", gradient: "from-[#fce8f1] via-[#f6d5e4] to-[#f4e6c8]" },
  shoes: { badge: "Premium picks", gradient: "from-[#f4e6c8] via-[#fff4ec] to-[#f6d5e4]" },
  wigs: { badge: "Best value", gradient: "from-[#f6d5e4] via-[#fce8f1] to-[#ead9c8]" },
  beauty: { badge: "Just landed", gradient: "from-[#fff4ec] via-[#fce8f1] to-[#f6d5e4]" },
  accessories: { badge: "Shop now", gradient: "from-[#ead9c8] via-[#f4e6c8] to-[#f6d5e4]" },
};

function representativeImage(products: CatalogProduct[], department: Department, featuredIds: string[]) {
  const inDepartment = products.filter(
    (product) =>
      (department.categories as readonly string[]).includes(product.category) && product.images.length > 0,
  );
  const featured = featuredIds
    .map((id) => inDepartment.find((product) => product.id === id))
    .find((product) => product != null);
  return (featured ?? inDepartment[0])?.images[0] ?? null;
}

export default async function HomePage() {
  await live();
  const [products, collections] = await Promise.all([loadCatalog(), loadCollections()]);
  const featured = collections.find((collection) => collection.isFeatured) ?? collections[0];
  const featuredIds = new Set(featured?.productIds ?? []);
  const collectionHref = featured ? `/collections/${featured.slug}` : "/shop?department=clothes";
  const tiles = visibleDepartments(products);
  const trending = (featured?.productIds ?? [])
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is CatalogProduct => Boolean(product))
    .slice(0, 8);
  const trendingList = trending.length > 0 ? trending : products.slice(0, 8);
  const landed = [...products]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((product) => !trendingList.some((item) => item.id === product.id))
    .slice(0, 4);
  const prices = products.flatMap((product) => product.variants.map((variant) => variant.pricePesewas));
  const lowest = prices.length > 0 ? Math.min(...prices) : 0;

  return (
    <main>
      <section className="relative isolate min-h-[78svh] overflow-hidden bg-brand-ink text-white">
        <Image
          src="/campaign/dream-edit.jpg"
          alt="A model in a fuchsia printed gown, seated beside a gold vase of pink flowers."
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_28%] animate-[hero-zoom_18s_ease-out_forwards]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/20" />
        <div className="relative mx-auto flex min-h-[78svh] max-w-6xl flex-col justify-end px-4 py-14 sm:px-6 lg:justify-center lg:py-20">
          <p className="inline-flex w-fit animate-[fade-up_700ms_ease-out] items-center rounded-full border border-gold/80 bg-black/25 px-3 py-1 text-[11px] font-semibold tracking-[0.18em] text-white uppercase backdrop-blur">
            Dream African Store · Premium pieces
          </p>
          <h1 className="mt-5 max-w-2xl animate-[fade-up_700ms_ease-out] text-4xl leading-tight font-extrabold [animation-delay:80ms] sm:text-5xl lg:text-6xl">
            Clothes, shoes &amp; wigs — curated for everyday elegance
          </h1>
          <p className="mt-4 max-w-xl animate-[fade-up_700ms_ease-out] text-base leading-relaxed text-white/85 [animation-delay:140ms] sm:text-lg">
            Contemporary African-inspired fashion for the United States. Guest checkout, clear sizing in inches,
            and shipping across the country.
          </p>
          <div className="mt-8 flex animate-[fade-up_700ms_ease-out] flex-wrap gap-3 [animation-delay:200ms]">
            <Link href={collectionHref} className={primaryClass}>
              Shop now
              <span aria-hidden>↗</span>
            </Link>
            <Link href="/shipping" className={ghostOnDarkClass}>
              Shipping info
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={eyebrowClass}>Shop by category</p>
              <h2 className={`mt-2 ${sectionTitleClass}`}>Find exactly what you need</h2>
              <span aria-hidden="true" className={goldRuleClass} />
            </div>
            <Link href="/shop" className="text-sm font-semibold text-brand hover:text-brand-deep">
              Browse full catalogue →
            </Link>
          </div>
        </Reveal>
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((department, index) => {
            const look = categoryLooks[department.slug] ?? categoryLooks.clothes;
            const image = representativeImage(products, department, featured?.productIds ?? []);
            return (
              <li key={department.slug}>
                <Reveal delayMs={index * 70}>
                  <Link
                    href={department.href}
                    className={`relative flex min-h-[9.5rem] overflow-hidden rounded-3xl bg-gradient-to-br ${look.gradient} p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand/10`}
                  >
                    <div className="relative z-10 flex flex-1 flex-col justify-between">
                      <span className="inline-flex w-fit rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-medium text-brand-ink">
                        {look.badge}
                      </span>
                      <span className="mt-6 text-2xl font-bold tracking-tight text-ink">{department.label}</span>
                    </div>
                    {image ? (
                      <div className="relative ml-3 h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-white/50 sm:h-28 sm:w-28">
                        <Image
                          src={`/media/${image.id}`}
                          alt=""
                          fill
                          sizes="112px"
                          className="object-cover transition duration-500 hover:scale-105"
                        />
                      </div>
                    ) : null}
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={eyebrowClass}>Trending now</p>
                <h2 className={`mt-2 ${sectionTitleClass}`}>Products our customers love</h2>
                <span aria-hidden="true" className={goldRuleClass} />
              </div>
              <Link href="/shop" className="text-sm font-semibold text-brand hover:text-brand-deep">
                View all products →
              </Link>
            </div>
          </Reveal>
          <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {trendingList.map((product, index) => (
              <li key={product.id}>
                <Reveal delayMs={Math.min(index, 5) * 60}>
                  <ProductCard
                    product={product}
                    variants={product.variants}
                    href={`/products/${product.slug}`}
                    featured={featuredIds.has(product.id)}
                  />
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {landed.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={eyebrowClass}>Just landed</p>
                <h2 className={`mt-2 ${sectionTitleClass}`}>Fresh stock &amp; restocks</h2>
                <span aria-hidden="true" className={goldRuleClass} />
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                  Newest published pieces from the collection.
                </p>
              </div>
              <Link href="/shop" className="text-sm font-semibold text-brand hover:text-brand-deep">
                Shop new arrivals →
              </Link>
            </div>
          </Reveal>
          <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4">
            {landed.map((product, index) => (
              <li key={product.id}>
                <Reveal delayMs={index * 60}>
                  <ProductCard
                    product={product}
                    variants={product.variants}
                    href={`/products/${product.slug}`}
                  />
                </Reveal>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <p className={eyebrowClass}>Why shop with us</p>
          <h2 className={`mt-2 max-w-2xl ${sectionTitleClass}`}>Built on quality, value, and trust</h2>
          <span aria-hidden="true" className={goldRuleClass} />
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Every piece is presented with clear photos, inch measurements, and stock you can trust before you buy.
          </p>
        </Reveal>
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              title: "Curated pieces",
              body: "Clothes, shoes, and wigs chosen for fit, fabric, and everyday wear — not filler inventory.",
            },
            {
              title: "Real support",
              body: "Questions on sizing, shipping, or an order status get a direct reply from the store.",
            },
            {
              title: "United States shipping",
              body: "Checkout in USD with city, state, and ZIP. Pickup appears when the owner publishes an address.",
            },
          ].map((item, index) => (
            <li key={item.title}>
              <Reveal delayMs={index * 80}>
                <div className="rounded-3xl border border-gold/30 bg-white p-6 transition hover:border-brand/40 hover:shadow-md hover:shadow-brand/5">
                  <h3 className="text-lg font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-brand-ink">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="max-w-xl text-white">
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">Premium pieces at clear prices.</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
              Explore the collection
              {lowest > 0 ? ` — pieces from ${formatMoney(lowest)}` : ""}. Guest checkout, no account required.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="inline-flex items-center justify-center rounded-full bg-white px-7 py-3 text-sm font-semibold text-brand-ink transition hover:bg-brand-soft">
              Start shopping
            </Link>
            <Link href="/contact" className={ghostOnDarkClass}>
              Contact
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
