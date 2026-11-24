import type { MetadataRoute } from "next";
import { loadCatalog, loadCollections } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await live();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [products, collections] = await Promise.all([loadCatalog(), loadCollections()]);
  return [
    { url: site, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/shop`, changeFrequency: "daily", priority: 0.8 },
    ...collections.map((collection) => ({
      url: `${site}/collections/${collection.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((product) => ({
      url: `${site}/products/${product.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
