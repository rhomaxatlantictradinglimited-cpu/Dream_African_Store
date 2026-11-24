import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { live } from "@/lib/request";

export const instant = false;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await live();
  const user = await requireAdmin();
  return (
    <div>
      <AdminNav email={user.email} />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</div>
    </div>
  );
}
