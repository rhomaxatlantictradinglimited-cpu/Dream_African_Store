import { createProduct } from "@/app/admin/actions";
import { fieldClass, primaryClass } from "@/components/styles";
import { productCategories } from "@/lib/format";
import { live } from "@/lib/request";

export const instant = false;

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await live();
  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : "";
  return (
    <main className="max-w-xl">
      <h1 className="font-serif text-5xl">New piece</h1>
      <p className="mt-3 text-sm text-muted">This starts as a draft. Add photographs on the next screen before publishing.</p>
      {error ? <p className="mt-4 text-sm text-plum" role="alert">{error}</p> : null}
      <form action={createProduct} className="mt-8 grid gap-4">
        <label className="text-sm font-medium" htmlFor="name">Name<input id="name" name="name" required className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="category">Category
          <select id="category" name="category" className={fieldClass} defaultValue="dress">
            {productCategories.map((category) => (
              <option key={category.value} value={category.value}>{category.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium" htmlFor="description">Description<textarea id="description" name="description" rows={3} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="fabric">Fabric<input id="fabric" name="fabric" className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="care">Care<input id="care" name="care" className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="fitNote">Fit note<textarea id="fitNote" name="fitNote" rows={2} className={fieldClass} /></label>
        <label className="text-sm font-medium" htmlFor="colours">Colors, one per line
          <textarea id="colours" name="colours" rows={3} className={fieldClass} defaultValue={"Plum #5C2E45"} required />
        </label>
        <fieldset>
          <legend className="text-sm font-medium">Sizes</legend>
          <div className="mt-2 flex gap-4 text-sm">
            {["XS", "S", "M", "L"].map((size) => (
              <label key={size}><input type="checkbox" name={`size_${size}`} defaultChecked /> {size}</label>
            ))}
          </div>
        </fieldset>
        <label className="text-sm font-medium" htmlFor="price">Price, USD<input id="price" name="price" inputMode="decimal" required className={fieldClass} defaultValue="890" /></label>
        <label className="text-sm font-medium" htmlFor="stock">Opening stock for each size and color<input id="stock" name="stock" inputMode="numeric" className={fieldClass} defaultValue="4" /></label>
        <button className={primaryClass} type="submit">Create draft</button>
      </form>
    </main>
  );
}
