"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { productCategories } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const allowedCategories = new Set(productCategories.map((category) => category.value));

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

function skuPrefix(name: string) {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return (initials || "SKU").slice(0, 4);
}

const dressGuide = [
  { size: "XS", bust: 32.3, waist: 26, hip: 35.4, length: 47.2 },
  { size: "S", bust: 33.9, waist: 27.6, hip: 37, length: 47.6 },
  { size: "M", bust: 36.2, waist: 29.9, hip: 39.4, length: 48 },
  { size: "L", bust: 38.6, waist: 32.3, hip: 41.7, length: 48.4 },
];

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/admin/login?error=credentials");
  const { data: userData } = await supabase.auth.getUser();
  const admin = createAdminClient();
  const membership = await admin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userData.user?.id ?? "")
    .maybeSingle();
  if (!membership.data) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=forbidden");
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function createProduct(formData: FormData) {
  const user = await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const categoryRaw = String(formData.get("category") || "dress");
  const category = allowedCategories.has(categoryRaw as (typeof productCategories)[number]["value"])
    ? categoryRaw
    : "dress";
  const description = String(formData.get("description") || "").trim();
  const fabric = String(formData.get("fabric") || "").trim();
  const care = String(formData.get("care") || "").trim();
  const fitNote = String(formData.get("fitNote") || "").trim();
  const price = Math.round(Number(formData.get("price")) * 100);
  const opening = Number(formData.get("stock") || 0);
  const colours = String(formData.get("colours") || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [colourName, hex] = line.split("#");
      return { name: colourName.trim(), hex: `#${(hex || "5C2E45").trim()}` };
    });
  const sizes = ["XS", "S", "M", "L"].filter((size) => formData.get(`size_${size}`) === "on");
  if (name.length < 2 || colours.length === 0 || sizes.length === 0 || !Number.isFinite(price) || price < 0) {
    redirect("/admin/products/new?error=Check the name, colors, sizes, and price.");
  }
  const admin = createAdminClient();
  const slugBase = slugify(name);
  let slug = slugBase || "piece";
  const existing = await admin.from("products").select("slug").ilike("slug", `${slug}%`);
  const taken = new Set((existing.data ?? []).map((row) => row.slug));
  if (taken.has(slug)) slug = `${slug}-${taken.size + 1}`;
  const { data: product, error } = await admin
    .from("products")
    .insert({
      slug,
      name,
      description,
      fabric,
      care,
      fit_note: fitNote,
      category,
      status: "draft",
      size_guide: dressGuide.filter((row) => sizes.includes(row.size)),
      body_guide:
        "These figures are garment measurements in inches, not body measurements. Compare them with your own measurements. If you are between sizes, choose the larger size.",
    })
    .select("id")
    .single();
  if (error || !product) redirect("/admin/products/new?error=The piece could not be created.");
  const prefix = skuPrefix(name);
  let order = 0;
  for (const colour of colours) {
    for (const size of sizes) {
      const { data: variant, error: variantError } = await admin
        .from("product_variants")
        .insert({
          product_id: product.id,
          sku: `${prefix}-${colour.name.replace(/\s+/g, "").toUpperCase()}-${size}`,
          size_label: size,
          colour_name: colour.name,
          colour_hex: colour.hex,
          price_pesewas: price,
          sort_order: order,
        })
        .select("id")
        .single();
      order += 1;
      if (variantError || !variant) continue;
      await admin.from("variant_stock").insert({ variant_id: variant.id, on_hand: 0 });
      if (opening > 0) {
        await admin.rpc("apply_stock_adjustment", {
          p_variant_id: variant.id,
          p_delta: opening,
          p_reason: "Opening stock",
          p_admin_id: user.id,
        });
      }
    }
  }
  revalidatePath("/admin/products");
  redirect(`/admin/products/${product.id}`);
}

export async function saveProductDetails(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const admin = createAdminClient();
  let sizeGuide: unknown = [];
  try {
    sizeGuide = JSON.parse(String(formData.get("sizeGuide") || "[]"));
  } catch {
    redirect(`/admin/products/${id}?error=The size guide must be valid JSON.`);
  }
  const categoryRaw = String(formData.get("category") || "dress");
  const category = allowedCategories.has(categoryRaw as (typeof productCategories)[number]["value"])
    ? categoryRaw
    : "dress";
  const { error } = await admin
    .from("products")
    .update({
      name: String(formData.get("name") || "").trim(),
      description: String(formData.get("description") || ""),
      fabric: String(formData.get("fabric") || ""),
      care: String(formData.get("care") || ""),
      fit_note: String(formData.get("fitNote") || ""),
      body_guide: String(formData.get("bodyGuide") || ""),
      model_measurements: String(formData.get("modelMeasurements") || "").trim() || null,
      category,
      size_guide: sizeGuide,
    })
    .eq("id", id);
  if (error) redirect(`/admin/products/${id}?error=${encodeURIComponent(error.message)}`);
  revalidatePath(`/admin/products/${id}`);
  revalidatePath(`/products/${String(formData.get("slug"))}`);
}

export async function setProductStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["draft", "published", "archived"].includes(status)) return;
  const admin = createAdminClient();
  await admin.from("products").update({ status }).eq("id", id);
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/");
  revalidatePath("/shop");
}

export async function saveVariants(formData: FormData) {
  const user = await requireAdmin();
  const productId = String(formData.get("productId"));
  const reason = String(formData.get("reason") || "").trim();
  const admin = createAdminClient();
  const { data: variants } = await admin
    .from("product_variants")
    .select("id, variant_stock(on_hand)")
    .eq("product_id", productId);
  for (const variant of variants ?? []) {
    const sku = String(formData.get(`sku_${variant.id}`) || "").trim();
    const price = Math.round(Number(formData.get(`price_${variant.id}`)) * 100);
    const stock = Number(formData.get(`stock_${variant.id}`));
    const colour = String(formData.get(`colour_${variant.id}`) || "").trim();
    const hex = String(formData.get(`hex_${variant.id}`) || "").trim();
    const size = String(formData.get(`size_${variant.id}`) || "").trim();
    if (!sku || !colour || !size || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      redirect(`/admin/products/${productId}?error=Check every SKU, price, color, size, and stock value.`);
    }
    const { error } = await admin
      .from("product_variants")
      .update({ sku, price_pesewas: price, colour_name: colour, colour_hex: hex || "#5C2E45", size_label: size })
      .eq("id", variant.id);
    if (error) redirect(`/admin/products/${productId}?error=${encodeURIComponent(error.message)}`);
    const stockRow = Array.isArray(variant.variant_stock) ? variant.variant_stock[0] : variant.variant_stock;
    const onHand = stockRow?.on_hand ?? 0;
    if (stock !== onHand) {
      if (reason.length < 2) redirect(`/admin/products/${productId}?error=Enter a reason for the stock change.`);
      const { error: stockError } = await admin.rpc("apply_stock_adjustment", {
        p_variant_id: variant.id,
        p_delta: stock - onHand,
        p_reason: reason,
        p_admin_id: user.id,
      });
      if (stockError) redirect(`/admin/products/${productId}?error=${encodeURIComponent(stockError.message)}`);
    }
  }
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/inventory");
}

export async function addVariant(formData: FormData) {
  const user = await requireAdmin();
  const productId = String(formData.get("productId"));
  const admin = createAdminClient();
  const price = Math.round(Number(formData.get("price")) * 100);
  const stock = Number(formData.get("stock") || 0);
  const { data: variant, error } = await admin
    .from("product_variants")
    .insert({
      product_id: productId,
      sku: String(formData.get("sku") || "").trim(),
      size_label: String(formData.get("size") || "").trim(),
      colour_name: String(formData.get("colour") || "").trim(),
      colour_hex: String(formData.get("hex") || "#5C2E45").trim(),
      price_pesewas: price,
    })
    .select("id")
    .single();
  if (error || !variant) redirect(`/admin/products/${productId}?error=${encodeURIComponent(error?.message || "Could not add the variant.")}`);
  await admin.from("variant_stock").insert({ variant_id: variant.id, on_hand: 0 });
  if (stock > 0) {
    await admin.rpc("apply_stock_adjustment", {
      p_variant_id: variant.id,
      p_delta: stock,
      p_reason: String(formData.get("reason") || "Opening stock"),
      p_admin_id: user.id,
    });
  }
  revalidatePath(`/admin/products/${productId}`);
}

export async function uploadImage(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const file = formData.get("file");
  const alt = String(formData.get("alt") || "").trim();
  const colour = String(formData.get("colour") || "").trim();
  if (!(file instanceof File) || file.size === 0) {
    redirect(`/admin/products/${productId}?error=Choose an image.`);
  }
  if (file.size > 8 * 1024 * 1024) redirect(`/admin/products/${productId}?error=Images must be 8 MB or smaller.`);
  const type = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/jpeg" ? "jpg" : "";
  if (!type) redirect(`/admin/products/${productId}?error=Use a JPEG, PNG, or WebP image.`);
  const admin = createAdminClient();
  const path = `catalog/${productId}/${crypto.randomUUID()}.${type}`;
  const { error: uploadError } = await admin.storage
    .from("product-images")
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
  if (uploadError) redirect(`/admin/products/${productId}?error=${encodeURIComponent(uploadError.message)}`);
  const { count } = await admin.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId);
  await admin.from("product_images").insert({
    product_id: productId,
    colour_name: colour || null,
    storage_path: path,
    alt: alt || "Product photograph",
    sort_order: count ?? 0,
  });
  revalidatePath(`/admin/products/${productId}`);
}

export async function updateImage(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const admin = createAdminClient();
  await admin
    .from("product_images")
    .update({
      alt: String(formData.get("alt") || ""),
      colour_name: String(formData.get("colour") || "").trim() || null,
    })
    .eq("id", String(formData.get("imageId")));
  revalidatePath(`/admin/products/${productId}`);
}

export async function moveImage(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const imageId = String(formData.get("imageId"));
  const direction = String(formData.get("direction"));
  const admin = createAdminClient();
  const { data } = await admin
    .from("product_images")
    .select("id, sort_order")
    .eq("product_id", productId)
    .order("sort_order");
  const images = data ?? [];
  const index = images.findIndex((image) => image.id === imageId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= images.length) return;
  const next = [...images];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  await Promise.all(next.map((image, sort) => admin.from("product_images").update({ sort_order: sort }).eq("id", image.id)));
  revalidatePath(`/admin/products/${productId}`);
}

export async function deleteImage(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const imageId = String(formData.get("imageId"));
  const admin = createAdminClient();
  const { data } = await admin.from("product_images").select("storage_path").eq("id", imageId).maybeSingle();
  if (data?.storage_path) await admin.storage.from("product-images").remove([data.storage_path]);
  await admin.from("product_images").delete().eq("id", imageId);
  revalidatePath(`/admin/products/${productId}`);
}

export async function saveCollections(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const admin = createAdminClient();
  const { data: collections } = await admin.from("collections").select("id");
  await admin.from("collection_products").delete().eq("product_id", productId);
  const rows = (collections ?? [])
    .filter((collection) => formData.get(`collection_${collection.id}`) === "on")
    .map((collection) => ({ collection_id: collection.id, product_id: productId, sort_order: 0 }));
  if (rows.length > 0) await admin.from("collection_products").insert(rows);
  revalidatePath(`/admin/products/${productId}`);
}

export async function adjustStock(formData: FormData) {
  const user = await requireAdmin();
  const variantId = String(formData.get("variantId"));
  const delta = Number(formData.get("delta"));
  const reason = String(formData.get("reason") || "").trim();
  if (!Number.isInteger(delta) || delta === 0 || reason.length < 2) {
    redirect("/admin/inventory?error=Enter a non-zero quantity and a reason.");
  }
  const admin = createAdminClient();
  const { error } = await admin.rpc("apply_stock_adjustment", {
    p_variant_id: variantId,
    p_delta: delta,
    p_reason: reason,
    p_admin_id: user.id,
  });
  if (error) redirect(`/admin/inventory?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
}

export async function markOrder(formData: FormData) {
  const user = await requireAdmin();
  const orderId = String(formData.get("orderId"));
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("mark_fulfillment", {
    p_order_id: orderId,
    p_to_status: String(formData.get("to")),
    p_admin_id: user.id,
    p_note: String(formData.get("note") || "") || null,
  });
  const result = data as { ok?: boolean; message?: string } | null;
  if (error || !result?.ok) {
    redirect(`/admin/orders/${orderId}?error=${encodeURIComponent(result?.message || error?.message || "Could not update fulfillment.")}`);
  }
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

export async function saveSettings(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const blank = (name: string) => {
    const value = String(formData.get(name) || "").trim();
    return value || null;
  };
  const taxRaw = String(formData.get("salesTaxPercent") ?? "").trim();
  const taxPercent = taxRaw === "" ? 0 : Number(taxRaw);
  const taxUpdate =
    Number.isFinite(taxPercent) && taxPercent >= 0 && taxPercent <= 25
      ? { sales_tax_millipercent: Math.round(taxPercent * 1000) }
      : {};
  await admin
    .from("store_settings")
    .update({
      ...taxUpdate,
      contact_email: blank("contactEmail"),
      contact_phone: blank("contactPhone"),
      whatsapp: blank("whatsapp"),
      instagram_url: blank("instagramUrl"),
      tiktok_url: blank("tiktokUrl"),
      facebook_url: blank("facebookUrl"),
      pickup_enabled: formData.get("pickupEnabled") === "on",
      pickup_name: blank("pickupName"),
      pickup_address: blank("pickupAddress"),
      pickup_hours: blank("pickupHours"),
      pickup_instructions: blank("pickupInstructions"),
      shipping_note: blank("shippingNote"),
      returns_note: blank("returnsNote"),
      low_stock_threshold: Number(formData.get("lowStockThreshold") || 2),
      reservation_ttl_minutes: Number(formData.get("reservationTtl") || 30),
    })
    .eq("id", 1);
  const { data: zones } = await admin.from("delivery_zones").select("id");
  for (const zone of zones ?? []) {
    const fee = Math.round(Number(formData.get(`fee_${zone.id}`)) * 100);
    if (!Number.isFinite(fee) || fee < 0) continue;
    await admin
      .from("delivery_zones")
      .update({
        name: String(formData.get(`name_${zone.id}`) || "").trim(),
        fee_pesewas: fee,
        is_active: formData.get(`active_${zone.id}`) === "on",
      })
      .eq("id", zone.id);
  }
  const newName = String(formData.get("newZoneName") || "").trim();
  const newFee = Math.round(Number(formData.get("newZoneFee")) * 100);
  if (newName && Number.isFinite(newFee) && newFee >= 0) {
    await admin.from("delivery_zones").insert({ name: newName, fee_pesewas: newFee, is_active: true });
  }
  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
}
