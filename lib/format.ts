export function salesTaxCents(subtotalCents: number, millipercent: number) {
  return Math.round((subtotalCents * millipercent) / 100_000);
}

export function formatTaxPercent(millipercent: number) {
  const percent = millipercent / 1000;
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(percent)}%`;
}

export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/New_York",
  }).format(new Date(value));
}

export const departments = [
  { slug: "clothes", label: "Clothes", href: "/shop?department=clothes", always: true, categories: ["dress", "co_ord", "top", "skirt"] },
  { slug: "shoes", label: "Shoes", href: "/shop?department=shoes", always: true, categories: ["shoe"] },
  { slug: "wigs", label: "Wigs", href: "/shop?department=wigs", always: true, categories: ["wig"] },
  { slug: "beauty", label: "Beauty", href: "/shop?department=beauty", always: false, categories: ["beauty"] },
  { slug: "accessories", label: "Accessories", href: "/shop?department=accessories", always: false, categories: ["accessory"] },
] as const;

export type Department = (typeof departments)[number];

export function departmentFromParam(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || raw === "fashion") return departments[0];
  return departments.find((item) => item.slug === raw) ?? departments[0];
}

export function departmentForCategory(category: string) {
  return departments.find((department) => (department.categories as readonly string[]).includes(category)) ?? null;
}

export function visibleDepartments<T extends { category: string }>(products: T[]) {
  return departments.filter(
    (department) =>
      department.always || products.some((product) => (department.categories as readonly string[]).includes(product.category)),
  );
}

export const categoryLabels: Record<string, string> = {
  dress: "Dresses",
  co_ord: "Sets",
  top: "Tops",
  skirt: "Skirts",
  shoe: "Shoes",
  wig: "Wigs",
  beauty: "Beauty",
  accessory: "Accessories",
};

export const productCategories = [
  { value: "dress", label: "Dress" },
  { value: "co_ord", label: "Set" },
  { value: "top", label: "Top" },
  { value: "skirt", label: "Skirt" },
  { value: "shoe", label: "Shoe" },
  { value: "wig", label: "Wig" },
  { value: "beauty", label: "Beauty" },
  { value: "accessory", label: "Accessory" },
] as const;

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
      return "Payment canceled";
    default:
      return "Payment pending";
  }
}

export function fulfillmentLabel(status: string) {
  switch (status) {
    case "dispatched":
      return "Shipped";
    case "ready_for_pickup":
      return "Ready for pickup";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Canceled";
    default:
      return "Awaiting fulfillment";
  }
}
