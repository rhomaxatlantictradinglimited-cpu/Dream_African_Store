import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Availability, FilterProduct, FilterVariant } from "@/lib/catalog/filters";
import { formatMoney, formatTaxPercent } from "@/lib/format";

export type SizeMeasure = {
  size: string;
  bust?: number;
  waist?: number;
  hip?: number;
  length?: number;
};

export type CatalogImage = {
  id: string;
  colourName: string | null;
  alt: string;
  sortOrder: number;
};

export type CatalogProduct = FilterProduct & {
  care: string;
  fitNote: string;
  sizeGuide: SizeMeasure[];
  bodyGuide: string;
  modelMeasurements: string | null;
  images: CatalogImage[];
};

export type StoreSettings = {
  storeName: string;
  marketCode: string;
  currencyCode: string;
  contactEmail: string | null;
  contactPhone: string | null;
  whatsapp: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  facebookUrl: string | null;
  pickupEnabled: boolean;
  pickupName: string | null;
  pickupAddress: string | null;
  pickupHours: string | null;
  pickupInstructions: string | null;
  salesTaxMillipercent: number;
  shippingNote: string | null;
  returnsNote: string | null;
};

export type DeliveryZone = {
  id: string;
  name: string;
  feePesewas: number;
};

export type StoreCollection = {
  id: string;
  slug: string;
  name: string;
  description: string;
  isFeatured: boolean;
  productIds: string[];
};

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  fabric: string;
  care: string;
  fit_note: string;
  category: string;
  size_guide: SizeMeasure[];
  body_guide: string;
  model_measurements: string | null;
  created_at: string;
  product_variants: {
    id: string;
    sku: string;
    size_label: string;
    colour_name: string;
    colour_hex: string;
    price_pesewas: number;
    sort_order: number;
  }[];
  product_images: {
    id: string;
    colour_name: string | null;
    alt: string;
    sort_order: number;
  }[];
};

const productSelect = `
  id, slug, name, description, fabric, care, fit_note, category, size_guide, body_guide,
  model_measurements, created_at,
  product_variants (id, sku, size_label, colour_name, colour_hex, price_pesewas, sort_order),
  product_images (id, colour_name, alt, sort_order)
`;

function mapProduct(row: ProductRow, availability: Map<string, Availability>): CatalogProduct {
  const variants: FilterVariant[] = [...row.product_variants]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      sizeLabel: variant.size_label,
      colourName: variant.colour_name,
      colourHex: variant.colour_hex,
      pricePesewas: variant.price_pesewas,
      availability: availability.get(variant.id) ?? "sold_out",
    }));
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    fabric: row.fabric,
    care: row.care,
    fitNote: row.fit_note,
    category: row.category,
    createdAt: row.created_at,
    sizeGuide: Array.isArray(row.size_guide) ? row.size_guide : [],
    bodyGuide: row.body_guide,
    modelMeasurements: row.model_measurements,
    images: [...row.product_images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((image) => ({
        id: image.id,
        colourName: image.colour_name,
        alt: image.alt,
        sortOrder: image.sort_order,
      })),
    variants,
  };
}

async function availabilityMap(ids: string[], preview: boolean) {
  const map = new Map<string, Availability>();
  if (ids.length === 0) return map;
  if (preview) {
    const admin = createAdminClient();
    const { data: stock } = await admin.from("variant_stock").select("variant_id, on_hand").in("variant_id", ids);
    const { data: holds } = await admin
      .from("inventory_reservations")
      .select("variant_id, quantity")
      .eq("status", "held")
      .gt("expires_at", new Date().toISOString())
      .in("variant_id", ids);
    const { data: settings } = await admin.from("store_settings").select("low_stock_threshold").eq("id", 1).single();
    const threshold = settings?.low_stock_threshold ?? 2;
    const held = new Map<string, number>();
    for (const hold of holds ?? []) {
      held.set(hold.variant_id, (held.get(hold.variant_id) ?? 0) + hold.quantity);
    }
    for (const row of stock ?? []) {
      const available = row.on_hand - (held.get(row.variant_id) ?? 0);
      map.set(
        row.variant_id,
        available <= 0 ? "sold_out" : available <= threshold ? "low" : "in_stock",
      );
    }
    return map;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("variant_availability", { ids });
  if (error) throw new Error(error.message);
  for (const row of (data ?? []) as { variant_id: string; availability: Availability }[]) {
    map.set(row.variant_id, row.availability);
  }
  return map;
}

export async function loadCatalog() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(productSelect)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as ProductRow[];
  const ids = rows.flatMap((row) => row.product_variants.map((variant) => variant.id));
  const availability = await availabilityMap(ids, false);
  return rows.map((row) => mapProduct(row, availability));
}

export async function loadProduct(slug: string, preview = false) {
  if (preview) {
    const admin = createAdminClient();
    const { data, error } = await admin.from("products").select(productSelect).eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as unknown as ProductRow;
    const availability = await availabilityMap(
      row.product_variants.map((variant) => variant.id),
      true,
    );
    return mapProduct(row, availability);
  }
  const catalog = await loadCatalog();
  return catalog.find((product) => product.slug === slug) ?? null;
}

export async function loadSettings(): Promise<{ settings: StoreSettings; zones: DeliveryZone[] }> {
  const supabase = await createClient();
  const [{ data: settings, error }, { data: zones, error: zoneError }] = await Promise.all([
    supabase.from("store_settings").select("*").eq("id", 1).single(),
    supabase.from("delivery_zones").select("id, name, fee_pesewas, sort_order").order("sort_order"),
  ]);
  if (error) throw new Error(error.message);
  if (zoneError) throw new Error(zoneError.message);
  return {
    settings: {
      storeName: settings.store_name,
      marketCode: settings.market_code,
      currencyCode: settings.currency_code,
      contactEmail: settings.contact_email,
      contactPhone: settings.contact_phone,
      whatsapp: settings.whatsapp,
      instagramUrl: settings.instagram_url,
      tiktokUrl: settings.tiktok_url,
      facebookUrl: settings.facebook_url,
      pickupEnabled: settings.pickup_enabled && Boolean(settings.pickup_address),
      pickupName: settings.pickup_name,
      pickupAddress: settings.pickup_address,
      pickupHours: settings.pickup_hours,
      pickupInstructions: settings.pickup_instructions,
      salesTaxMillipercent: settings.sales_tax_millipercent,
      shippingNote: settings.shipping_note,
      returnsNote: settings.returns_note,
    },
    zones: (zones ?? []).map((zone) => ({
      id: zone.id,
      name: zone.name,
      feePesewas: zone.fee_pesewas,
    })),
  };
}

export async function loadCollections(): Promise<StoreCollection[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collections")
    .select("id, slug, name, description, is_featured, collection_products(product_id, sort_order)")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((collection) => ({
    id: collection.id,
    slug: collection.slug,
    name: collection.name,
    description: collection.description,
    isFeatured: collection.is_featured,
    productIds: [...(collection.collection_products ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => item.product_id),
  }));
}

export function purchaseNote(settings: StoreSettings, zones: DeliveryZone[]) {
  const parts: string[] = [];
  if (zones.length > 0) {
    const lowest = Math.min(...zones.map((zone) => zone.feePesewas));
    parts.push(`Shipping from ${formatMoney(lowest)}, depending on the zone.`);
  }
  if (settings.salesTaxMillipercent > 0) {
    parts.push(`Sales tax of ${formatTaxPercent(settings.salesTaxMillipercent)} is added to merchandise at checkout.`);
  }
  if (settings.pickupEnabled && settings.pickupAddress) {
    parts.push(
      `Pickup from ${settings.pickupName ? `${settings.pickupName}, ` : ""}${settings.pickupAddress}${settings.pickupHours ? `. ${settings.pickupHours}` : "."}`,
    );
  }
  return parts.join(" ");
}
