import { formatMoney } from "@/lib/format";

export type Availability = "in_stock" | "low" | "sold_out";

export type ShopSort = "newest" | "price_asc" | "price_desc" | "name";

export type ShopFilters = {
  q?: string;
  category?: string;
  size?: string;
  colour?: string;
  minPesewas?: number;
  maxPesewas?: number;
  availability?: "in_stock" | "sold_out";
  sort: ShopSort;
};

export type FilterVariant = {
  id: string;
  sku: string;
  sizeLabel: string;
  colourName: string;
  colourHex: string;
  pricePesewas: number;
  availability: Availability;
};

export type FilterProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  fabric: string;
  category: string;
  createdAt: string;
  variants: FilterVariant[];
};

const sorts = new Set<ShopSort>(["newest", "price_asc", "price_desc", "name"]);

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function cedisParamToPesewas(value: string | undefined) {
  if (!value?.trim()) return undefined;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return undefined;
  return Math.round(amount * 100);
}

export function parseFilters(
  input: Record<string, string | string[] | undefined>,
): ShopFilters {
  const sortValue = first(input.sort);
  const availability = first(input.availability);
  return {
    q: first(input.q)?.trim() || undefined,
    category: first(input.category)?.trim() || undefined,
    size: first(input.size)?.trim() || undefined,
    colour: first(input.colour)?.trim() || undefined,
    minPesewas: cedisParamToPesewas(first(input.min)),
    maxPesewas: cedisParamToPesewas(first(input.max)),
    availability:
      availability === "in_stock" || availability === "sold_out"
        ? availability
        : undefined,
    sort: sortValue && sorts.has(sortValue as ShopSort) ? (sortValue as ShopSort) : "newest",
  };
}

export function variantMatches(
  product: FilterProduct,
  variant: FilterVariant,
  filters: ShopFilters,
) {
  if (filters.category && product.category !== filters.category) return false;
  if (filters.size && variant.sizeLabel !== filters.size) return false;
  if (
    filters.colour &&
    variant.colourName.toLowerCase() !== filters.colour.toLowerCase()
  ) {
    return false;
  }
  if (filters.minPesewas != null && variant.pricePesewas < filters.minPesewas) return false;
  if (filters.maxPesewas != null && variant.pricePesewas > filters.maxPesewas) return false;
  if (filters.availability === "in_stock" && variant.availability === "sold_out") return false;
  if (filters.availability === "sold_out" && variant.availability !== "sold_out") return false;
  if (filters.q) {
    const haystack = [
      product.name,
      product.description,
      product.fabric,
      variant.colourName,
      variant.sizeLabel,
      variant.sku,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(filters.q.toLowerCase())) return false;
  }
  return true;
}

export function matchingVariants(product: FilterProduct, filters: ShopFilters) {
  return product.variants.filter((variant) => variantMatches(product, variant, filters));
}

export function filterProducts<T extends FilterProduct>(products: T[], filters: ShopFilters) {
  const matched = products
    .map((product) => ({ product, variants: matchingVariants(product, filters) }))
    .filter((entry) => entry.variants.length > 0);

  matched.sort((a, b) => {
    if (filters.sort === "name") return a.product.name.localeCompare(b.product.name);
    if (filters.sort === "price_asc" || filters.sort === "price_desc") {
      const aPrice = Math.min(...a.variants.map((variant) => variant.pricePesewas));
      const bPrice = Math.min(...b.variants.map((variant) => variant.pricePesewas));
      const delta = filters.sort === "price_asc" ? aPrice - bPrice : bPrice - aPrice;
      if (delta !== 0) return delta;
    }
    return a.product.createdAt < b.product.createdAt ? 1 : -1;
  });

  return matched;
}

export function filtersToQuery(filters: ShopFilters, extras?: Record<string, string>) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.size) params.set("size", filters.size);
  if (filters.colour) params.set("colour", filters.colour);
  if (filters.minPesewas != null) params.set("min", String(filters.minPesewas / 100));
  if (filters.maxPesewas != null) params.set("max", String(filters.maxPesewas / 100));
  if (filters.availability) params.set("availability", filters.availability);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  for (const [key, value] of Object.entries(extras ?? {})) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function appliedFilters(filters: ShopFilters) {
  const chips: { key: string; label: string }[] = [];
  if (filters.q) chips.push({ key: "q", label: `Search: ${filters.q}` });
  if (filters.category) chips.push({ key: "category", label: filters.category });
  if (filters.size) chips.push({ key: "size", label: `Size ${filters.size}` });
  if (filters.colour) chips.push({ key: "colour", label: filters.colour });
  if (filters.minPesewas != null) chips.push({ key: "min", label: `From ${filters.minPesewas / 100}` });
  if (filters.maxPesewas != null) chips.push({ key: "max", label: `Up to ${filters.maxPesewas / 100}` });
  if (filters.availability === "in_stock") chips.push({ key: "availability", label: "In stock" });
  if (filters.availability === "sold_out") chips.push({ key: "availability", label: "Sold out" });
  if (filters.sort !== "newest") chips.push({ key: "sort", label: filters.sort });
  return chips;
}

export function withoutFilter(filters: ShopFilters, key: string): ShopFilters {
  return {
    ...filters,
    q: key === "q" ? undefined : filters.q,
    category: key === "category" ? undefined : filters.category,
    size: key === "size" ? undefined : filters.size,
    colour: key === "colour" ? undefined : filters.colour,
    minPesewas: key === "min" ? undefined : filters.minPesewas,
    maxPesewas: key === "max" ? undefined : filters.maxPesewas,
    availability: key === "availability" ? undefined : filters.availability,
    sort: key === "sort" ? "newest" : filters.sort,
  };
}
