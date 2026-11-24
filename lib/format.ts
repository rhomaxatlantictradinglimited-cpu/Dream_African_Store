export function formatMoney(pesewas: number) {
  const cedis = pesewas / 100;
  const formatted = new Intl.NumberFormat("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cedis);
  return `GH₵ ${formatted}`;
}

export function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Accra",
  }).format(new Date(value));
}

export const departments = [
  { slug: "fashion", label: "Fashion", href: "/shop" },
  { slug: "beauty", label: "Beauty", href: "/shop?department=beauty" },
  { slug: "hair", label: "Hair", href: "/shop?department=hair" },
  { slug: "accessories", label: "Accessories", href: "/shop?department=accessories" },
  { slug: "more", label: "More", href: "/shop?department=more" },
] as const;

export function departmentFromParam(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return departments.find((item) => item.slug === raw) ?? departments[0];
}

export const categoryLabels: Record<string, string> = {
  dress: "Dresses",
  co_ord: "Co-ords",
  top: "Tops",
  skirt: "Skirts",
};

export function categoryLabel(category: string) {
  return categoryLabels[category] ?? category;
}

export function paymentLabel(status: string) {
  switch (status) {
    case "paid":
      return "Paid";
    case "failed":
      return "Payment failed";
    case "cancelled":
      return "Payment cancelled";
    default:
      return "Payment pending";
  }
}

export function fulfillmentLabel(status: string) {
  switch (status) {
    case "dispatched":
      return "Dispatched";
    case "ready_for_pickup":
      return "Ready for collection";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    default:
      return "Awaiting fulfilment";
  }
}
