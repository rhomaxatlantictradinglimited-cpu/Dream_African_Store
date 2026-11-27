import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatMoney } from "@/lib/format";

export type QuoteLineInput = {
  variantId: string;
  quantity: number;
  seenPricePesewas?: number;
};

export type QuoteItem = {
  variantId: string;
  productName: string;
  productSlug: string;
  sku: string;
  sizeLabel: string;
  colourName: string;
  imageId: string | null;
  imageAlt: string;
  unitPricePesewas: number;
  quantity: number;
  lineTotalPesewas: number;
  availability: "in_stock" | "low" | "sold_out";
};

export type BagQuote = {
  items: QuoteItem[];
  removed: string[];
  changes: string[];
  signature: string;
  subtotalPesewas: number;
};

type VariantRow = {
  id: string;
  sku: string;
  size_label: string;
  colour_name: string;
  price_pesewas: number;
  active: boolean;
  product_id: string;
  products: { name: string; slug: string; status: string } | { name: string; slug: string; status: string }[];
  variant_stock: { on_hand: number } | { on_hand: number }[] | null;
};

export function createOrderToken() {
  return randomBytes(32).toString("base64url");
}

export function hashOrderToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function quoteSignature(items: { variantId: string; unitPricePesewas: number; quantity: number }[]) {
  return [...items]
    .sort((a, b) => a.variantId.localeCompare(b.variantId))
    .map((item) => `${item.variantId}:${item.unitPricePesewas}:${item.quantity}`)
    .join("|");
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function quoteBag(lines: QuoteLineInput[]): Promise<BagQuote> {
  const requested = new Map<string, QuoteLineInput>();
  for (const line of lines) {
    if (!line.variantId) continue;
    const current = requested.get(line.variantId);
    requested.set(line.variantId, {
      variantId: line.variantId,
      quantity: Math.min(10, (current?.quantity ?? 0) + line.quantity),
      seenPricePesewas: line.seenPricePesewas ?? current?.seenPricePesewas,
    });
  }
  const ids = [...requested.keys()];
  if (ids.length === 0) {
    return { items: [], removed: [], changes: [], signature: "", subtotalPesewas: 0 };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("product_variants")
    .select(
      "id, sku, size_label, colour_name, price_pesewas, active, product_id, products!inner(name, slug, status), variant_stock(on_hand)",
    )
    .in("id", ids);
  if (error) throw new Error(error.message);

  const { data: holds, error: holdError } = await admin
    .from("inventory_reservations")
    .select("variant_id, quantity")
    .eq("status", "held")
    .gt("expires_at", new Date().toISOString())
    .in("variant_id", ids);
  if (holdError) throw new Error(holdError.message);

  const { data: images } = await admin
    .from("product_images")
    .select("id, product_id, colour_name, alt, sort_order")
    .in(
      "product_id",
      ((data ?? []) as unknown as VariantRow[]).map((row) => row.product_id),
    );

  const held = new Map<string, number>();
  for (const hold of holds ?? []) {
    held.set(hold.variant_id, (held.get(hold.variant_id) ?? 0) + hold.quantity);
  }
  const byId = new Map(((data ?? []) as unknown as VariantRow[]).map((row) => [row.id, row]));
  const items: QuoteItem[] = [];
  const removed: string[] = [];
  const changes: string[] = [];

  for (const line of requested.values()) {
    const row = byId.get(line.variantId);
    const product = row ? one(row.products) : null;
    const stock = row ? one(row.variant_stock) : null;
    if (!row || !product || product.status !== "published" || !row.active || !stock) {
      removed.push("A piece in your cart is no longer available.");
      continue;
    }
    const available = Math.max(0, stock.on_hand - (held.get(row.id) ?? 0));
    const label = `${product.name} in ${row.colour_name}, size ${row.size_label}`;
    if (available <= 0) {
      removed.push(`${label} is sold out.`);
      continue;
    }
    const quantity = Math.min(line.quantity, available, 10);
    if (quantity < line.quantity) {
      changes.push(`Only ${quantity} ${quantity === 1 ? "piece is" : "pieces are"} available for ${label}. The quantity has been reduced.`);
    }
    if (
      typeof line.seenPricePesewas === "number" &&
      line.seenPricePesewas > 0 &&
      line.seenPricePesewas !== row.price_pesewas
    ) {
      changes.push(
        `${label} changed from ${formatMoney(line.seenPricePesewas)} to ${formatMoney(row.price_pesewas)}.`,
      );
    }
    const image = (images ?? [])
      .filter((item) => item.product_id === row.product_id)
      .filter((item) => !item.colour_name || item.colour_name === row.colour_name)
      .sort((a, b) => a.sort_order - b.sort_order)[0];
    const availability = available <= 2 ? "low" : "in_stock";
    items.push({
      variantId: row.id,
      productName: product.name,
      productSlug: product.slug,
      sku: row.sku,
      sizeLabel: row.size_label,
      colourName: row.colour_name,
      imageId: image?.id ?? null,
      imageAlt: image?.alt ?? product.name,
      unitPricePesewas: row.price_pesewas,
      quantity,
      lineTotalPesewas: row.price_pesewas * quantity,
      availability,
    });
  }

  return {
    items,
    removed,
    changes,
    signature: quoteSignature(items),
    subtotalPesewas: items.reduce((sum, item) => sum + item.lineTotalPesewas, 0),
  };
}

export async function releaseExpiredReservations() {
  const admin = createAdminClient();
  const { error } = await admin.rpc("release_expired_reservations");
  if (error) throw new Error(error.message);
}
