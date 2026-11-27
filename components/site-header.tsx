import { loadCatalog } from "@/lib/catalog/load";
import { visibleDepartments } from "@/lib/format";
import { live } from "@/lib/request";
import { HeaderBar } from "@/components/header-bar";

export async function SiteHeader() {
  await live();
  const products = await loadCatalog();
  return <HeaderBar departments={visibleDepartments(products)} />;
}
