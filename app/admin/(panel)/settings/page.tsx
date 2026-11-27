import { saveSettings } from "@/app/admin/actions";
import { fieldClass, primaryClass } from "@/components/styles";
import { createAdminClient } from "@/lib/supabase/admin";
import { live } from "@/lib/request";

export const instant = false;

export default async function SettingsPage() {
  await live();
  const admin = createAdminClient();
  const [{ data: settings }, { data: zones }] = await Promise.all([
    admin.from("store_settings").select("*").eq("id", 1).single(),
    admin.from("delivery_zones").select("*").order("sort_order"),
  ]);
  if (!settings) return null;
  return (
    <main className="max-w-2xl">
      <h1 className="font-serif text-5xl">Settings</h1>
      <form action={saveSettings} className="mt-8 grid gap-4">
        <h2 className="font-serif text-3xl">Contact</h2>
        <p className="text-sm text-muted">Empty fields stay off the shop. Only filled-in links are shown.</p>
        <label className="text-sm" htmlFor="contactEmail">Email<input id="contactEmail" name="contactEmail" defaultValue={settings.contact_email ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="contactPhone">Phone<input id="contactPhone" name="contactPhone" defaultValue={settings.contact_phone ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="whatsapp">WhatsApp number<input id="whatsapp" name="whatsapp" defaultValue={settings.whatsapp ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="instagramUrl">Instagram URL<input id="instagramUrl" name="instagramUrl" defaultValue={settings.instagram_url ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="tiktokUrl">TikTok URL<input id="tiktokUrl" name="tiktokUrl" defaultValue={settings.tiktok_url ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="facebookUrl">Facebook URL<input id="facebookUrl" name="facebookUrl" defaultValue={settings.facebook_url ?? ""} className={fieldClass} /></label>

        <h2 className="mt-6 font-serif text-3xl">Pickup</h2>
        <label className="text-sm"><input type="checkbox" name="pickupEnabled" defaultChecked={settings.pickup_enabled} className="mr-2" />Offer pickup</label>
        <label className="text-sm" htmlFor="pickupName">Name<input id="pickupName" name="pickupName" defaultValue={settings.pickup_name ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="pickupAddress">Address<input id="pickupAddress" name="pickupAddress" defaultValue={settings.pickup_address ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="pickupHours">Hours<input id="pickupHours" name="pickupHours" defaultValue={settings.pickup_hours ?? ""} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="pickupInstructions">Instructions<textarea id="pickupInstructions" name="pickupInstructions" defaultValue={settings.pickup_instructions ?? ""} rows={3} className={fieldClass} /></label>
        <p className="text-sm text-muted">Shoppers see these instructions at checkout and on the shipping page. Leave them blank until you have them.</p>

        <h2 className="mt-6 font-serif text-3xl">Sales tax</h2>
        <label className="text-sm" htmlFor="salesTaxPercent">Percent<input id="salesTaxPercent" name="salesTaxPercent" inputMode="decimal" defaultValue={(settings.sales_tax_millipercent / 1000).toString()} className={fieldClass} /></label>
        <p className="text-sm text-muted">Charged on the merchandise subtotal. Shipping is not taxed. Leave 0 until you set the rate for this store.</p>

        <h2 className="mt-6 font-serif text-3xl">Shipping and returns</h2>
        <label className="text-sm" htmlFor="shippingNote">Shipping note<textarea id="shippingNote" name="shippingNote" defaultValue={settings.shipping_note ?? ""} rows={3} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="returnsNote">Returns note<textarea id="returnsNote" name="returnsNote" defaultValue={settings.returns_note ?? ""} rows={3} className={fieldClass} /></label>
        <p className="text-sm text-muted">Shown on the shipping page. Leave either note blank until you write it. The zone fees and pickup details are already listed.</p>

        <h2 className="mt-6 font-serif text-3xl">Shipping zones</h2>
        {(zones ?? []).map((zone) => (
          <fieldset key={zone.id} className="grid gap-2 border border-line p-3">
            <label className="text-sm" htmlFor={`name_${zone.id}`}>Name<input id={`name_${zone.id}`} name={`name_${zone.id}`} defaultValue={zone.name} className={fieldClass} /></label>
            <label className="text-sm" htmlFor={`fee_${zone.id}`}>Fee, USD<input id={`fee_${zone.id}`} name={`fee_${zone.id}`} defaultValue={(zone.fee_pesewas / 100).toFixed(2)} className={fieldClass} /></label>
            <label className="text-sm"><input type="checkbox" name={`active_${zone.id}`} defaultChecked={zone.is_active} className="mr-2" />Active</label>
          </fieldset>
        ))}
        <fieldset className="grid gap-2 border border-dashed border-line p-3">
          <legend className="px-1 text-sm">Add a zone</legend>
          <label className="text-sm" htmlFor="newZoneName">Name<input id="newZoneName" name="newZoneName" className={fieldClass} /></label>
          <label className="text-sm" htmlFor="newZoneFee">Fee, USD<input id="newZoneFee" name="newZoneFee" className={fieldClass} /></label>
        </fieldset>
        <label className="text-sm" htmlFor="lowStockThreshold">Low-stock threshold<input id="lowStockThreshold" name="lowStockThreshold" defaultValue={settings.low_stock_threshold} className={fieldClass} /></label>
        <label className="text-sm" htmlFor="reservationTtl">Reservation minutes<input id="reservationTtl" name="reservationTtl" defaultValue={settings.reservation_ttl_minutes} className={fieldClass} /></label>
        <button className={primaryClass} type="submit">Save settings</button>
      </form>
    </main>
  );
}
