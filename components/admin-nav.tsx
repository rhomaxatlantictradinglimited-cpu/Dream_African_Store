import Link from "next/link";
import { signOut } from "@/app/admin/actions";

const links = [
  ["/admin", "Overview"],
  ["/admin/products", "Pieces"],
  ["/admin/orders", "Orders"],
  ["/admin/inventory", "Stock"],
  ["/admin/settings", "Settings"],
];

export function AdminNav({ email }: { email?: string }) {
  return (
    <div className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm sm:px-6">
        <p className="font-medium">Store</p>
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="hover:text-plum">{label}</Link>
        ))}
        <form action={signOut} className="basis-full sm:ml-auto sm:basis-auto">
          <button type="submit" className="underline">{email || "Sign out"}</button>
        </form>
      </div>
    </div>
  );
}
