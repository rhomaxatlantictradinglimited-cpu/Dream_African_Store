import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addVariant,
  deleteImage,
  moveImage,
  saveCollections,
  saveProductDetails,
  saveVariants,
  setProductStatus,
  updateImage,
  uploadImage,
} from "@/app/admin/actions";
import { fieldClass, primaryClass, quietClass } from "@/components/styles";
import { productCategories } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { live } from "@/lib/request";

export const instant = false;

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const { id } = await params;
  const query = await searchParams;
  const admin = createAdminClient();
  const { data: product } = await admin
    .from("products")
    .select("id, slug, name, description, fabric, care, fit_note, body_guide, model_measurements, category, status, size_guide")
    .eq("id", id)
    .maybeSingle();
  if (!product) notFound();
  const [{ data: variants }, { data: images }, { data: collections }, { data: memberships }] = await Promise.all([
    admin.from("product_variants").select("id, sku, size_label, colour_name, colour_hex, price_pesewas, variant_stock(on_hand)").eq("product_id", id).order("sort_order"),
    admin.from("product_images").select("id, colour_name, alt, sort_order, storage_path").eq("product_id", id).order("sort_order"),
    admin.from("collections").select("id, name").order("name"),
    admin.from("collection_products").select("collection_id").eq("product_id", id),
  ]);
  const memberIds = new Set((memberships ?? []).map((item) => item.collection_id));
  const error = typeof query.error === "string" ? query.error : "";

  return (
    <main className="grid gap-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-5xl">{product.name}</h1>
          <p className="mt-2 text-sm text-muted">Status: {product.status}</p>
        </div>
        <Link href={`/products/${product.slug}?preview=1`} className={quietClass}>Preview</Link>
      </div>
      {error ? <p className="border border-plum bg-rose px-4 py-3 text-sm" role="alert">{error}</p> : null}

      <form action={setProductStatus} className="flex flex-wrap gap-2">
        <input type="hidden" name="id" value={product.id} />
        {product.status !== "published" ? <button className={primaryClass} name="status" value="published" type="submit">Publish</button> : null}
        {product.status === "published" ? <button className={quietClass} name="status" value="draft" type="submit">Unpublish</button> : null}
        {product.status !== "archived" ? <button className={quietClass} name="status" value="archived" type="submit">Archive</button> : null}
      </form>

      <form action={saveProductDetails} className="grid max-w-2xl gap-4">
        <h2 className="font-serif text-3xl">Details</h2>
        <input type="hidden" name="id" value={product.id} />
        <input type="hidden" name="slug" value={product.slug} />
        <label className="text-sm font-medium" htmlFor="name">Name<input id="name" name="name" defaultValue={product.name} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="category">Category
          <select id="category" name="category" defaultValue={product.category} className={fieldClass}>
            {productCategories.map((category) => (
              <option key={category.value} value={category.value}>{category.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium" htmlFor="description">Description<textarea id="description" name="description" defaultValue={product.description} rows={3} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="fabric">Fabric<input id="fabric" name="fabric" defaultValue={product.fabric} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="care">Care<input id="care" name="care" defaultValue={product.care} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="fitNote">Fit note<textarea id="fitNote" name="fitNote" defaultValue={product.fit_note} rows={2} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="bodyGuide">Body measurement note<textarea id="bodyGuide" name="bodyGuide" defaultValue={product.body_guide} rows={3} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="modelMeasurements">Model measurements, optional<textarea id="modelMeasurements" name="modelMeasurements" defaultValue={product.model_measurements ?? ""} rows={2} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="sizeGuide">Garment size guide JSON, inches<textarea id="sizeGuide" name="sizeGuide" defaultValue={JSON.stringify(product.size_guide, null, 2)} rows={8} className={fieldClass} /></label>
        <button className={primaryClass} type="submit">Save details</button>
      </form>

      <section>
        <h2 className="font-serif text-3xl">Photographs</h2>
        <ul className="mt-4 grid gap-4">
          {(images ?? []).map((image) => (
            <li key={image.id} className="grid gap-3 border border-line bg-white p-3 sm:grid-cols-[6rem_1fr]">
              <div className="relative aspect-[3/4] bg-rose/40">
                <Image src={`/media/${image.id}`} alt="" fill sizes="96px" className="object-cover" />
              </div>
              <form action={updateImage} className="grid gap-2">
                <input type="hidden" name="productId" value={product.id} />
                <input type="hidden" name="imageId" value={image.id} />
                <label className="text-sm" htmlFor={`alt-${image.id}`}>Alt text<input id={`alt-${image.id}`} name="alt" defaultValue={image.alt} className={fieldClass} /></label>
                <label className="text-sm" htmlFor={`colour-${image.id}`}>Color, blank if it applies to every color<input id={`colour-${image.id}`} name="colour" defaultValue={image.colour_name ?? ""} className={fieldClass} /></label>
                <div className="flex flex-wrap gap-2">
                  <button className={quietClass} type="submit">Save text</button>
                  <button className={quietClass} formAction={moveImage} name="direction" value="up" type="submit">Move up</button>
                  <button className={quietClass} formAction={moveImage} name="direction" value="down" type="submit">Move down</button>
                  <button className={quietClass} formAction={deleteImage} type="submit">Delete</button>
                </div>
              </form>
            </li>
          ))}
        </ul>
        <form action={uploadImage} className="mt-4 grid max-w-xl gap-3">
          <input type="hidden" name="productId" value={product.id} />
          <label className="text-sm font-medium" htmlFor="file">Upload<input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1 block text-sm" /></label>
          <label className="text-sm font-medium" htmlFor="upload-alt">Alt text<input id="upload-alt" name="alt" className={fieldClass} /></label>
          <label className="text-sm font-medium" htmlFor="upload-colour">Color name<input id="upload-colour" name="colour" className={fieldClass} /></label>
          <button className={primaryClass} type="submit">Upload photograph</button>
        </form>
      </section>

      <section>
        <h2 className="font-serif text-3xl">Sizes and colors</h2>
        <form action={saveVariants} className="mt-4 overflow-x-auto">
          <input type="hidden" name="productId" value={product.id} />
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 font-medium">Color</th>
                <th className="py-2 font-medium">Hex</th>
                <th className="py-2 font-medium">Size</th>
                <th className="py-2 font-medium">SKU</th>
                <th className="py-2 font-medium">Price, USD</th>
                <th className="py-2 font-medium">Stock</th>
              </tr>
            </thead>
            <tbody>
              {(variants ?? []).map((variant) => {
                const stock = Array.isArray(variant.variant_stock) ? variant.variant_stock[0] : variant.variant_stock;
                return (
                  <tr key={variant.id} className="border-b border-line/80">
                    <td className="py-2 pr-2"><input name={`colour_${variant.id}`} defaultValue={variant.colour_name} aria-label={`Color for ${variant.sku}`} className="w-full border border-line px-2 py-2" /></td>
                    <td className="py-2 pr-2"><input name={`hex_${variant.id}`} defaultValue={variant.colour_hex} aria-label={`Hex for ${variant.sku}`} className="w-28 border border-line px-2 py-2" /></td>
                    <td className="py-2 pr-2"><input name={`size_${variant.id}`} defaultValue={variant.size_label} aria-label={`Size for ${variant.sku}`} className="w-16 border border-line px-2 py-2" /></td>
                    <td className="py-2 pr-2"><input name={`sku_${variant.id}`} defaultValue={variant.sku} aria-label={`SKU for ${variant.sku}`} className="w-full border border-line px-2 py-2" /></td>
                    <td className="py-2 pr-2"><input name={`price_${variant.id}`} defaultValue={(variant.price_pesewas / 100).toFixed(2)} inputMode="decimal" aria-label={`Price for ${variant.sku}`} className="w-24 border border-line px-2 py-2" /></td>
                    <td className="py-2"><input name={`stock_${variant.id}`} defaultValue={stock?.on_hand ?? 0} inputMode="numeric" aria-label={`Stock for ${variant.sku}`} className="w-20 border border-line px-2 py-2" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <label className="mt-4 block text-sm font-medium" htmlFor="reason">Reason, required if any stock number changed
            <input id="reason" name="reason" className={fieldClass} placeholder="Received a delivery" />
          </label>
          <button className={`${primaryClass} mt-4`} type="submit">Save sizes and colors</button>
        </form>
        <form action={addVariant} className="mt-8 grid max-w-xl gap-3 border border-line p-4">
          <h3 className="font-medium">Add a size and color</h3>
          <input type="hidden" name="productId" value={product.id} />
          <label className="text-sm" htmlFor="new-colour">Color<input id="new-colour" name="colour" required className={fieldClass} /></label>
          <label className="text-sm" htmlFor="new-hex">Hex<input id="new-hex" name="hex" defaultValue="#5C2E45" className={fieldClass} /></label>
          <label className="text-sm" htmlFor="new-size">Size<input id="new-size" name="size" required className={fieldClass} /></label>
          <label className="text-sm" htmlFor="new-sku">SKU<input id="new-sku" name="sku" required className={fieldClass} /></label>
          <label className="text-sm" htmlFor="new-price">Price, USD<input id="new-price" name="price" inputMode="decimal" required className={fieldClass} /></label>
          <label className="text-sm" htmlFor="new-stock">Opening stock<input id="new-stock" name="stock" inputMode="numeric" defaultValue="0" className={fieldClass} /></label>
          <label className="text-sm" htmlFor="new-reason">Reason<input id="new-reason" name="reason" defaultValue="Opening stock" className={fieldClass} /></label>
          <button className={quietClass} type="submit">Add variant</button>
        </form>
      </section>

      <form action={saveCollections} className="grid gap-3">
        <h2 className="font-serif text-3xl">Collections</h2>
        <input type="hidden" name="productId" value={product.id} />
        {(collections ?? []).map((collection) => (
          <label key={collection.id} className="text-sm">
            <input type="checkbox" name={`collection_${collection.id}`} defaultChecked={memberIds.has(collection.id)} className="mr-2" />
            {collection.name}
          </label>
        ))}
        <button className={primaryClass} type="submit">Save collections</button>
      </form>
    </main>
  );
}
