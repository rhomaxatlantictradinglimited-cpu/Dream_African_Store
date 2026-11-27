import Image from "next/image";
import Link from "next/link";
import { loadCatalog, loadSettings } from "@/lib/catalog/load";
import { visibleDepartments } from "@/lib/format";
import { live } from "@/lib/request";

export async function SiteFooter() {
  await live();
  const [{ settings }, products] = await Promise.all([loadSettings(), loadCatalog()]);
  const departments = visibleDepartments(products);
  const contactLinks = [
    settings.contactEmail ? { href: `mailto:${settings.contactEmail}`, label: settings.contactEmail } : null,
    settings.contactPhone ? { href: `tel:${settings.contactPhone.replace(/\s/g, "")}`, label: settings.contactPhone } : null,
    settings.whatsapp ? { href: `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`, label: "WhatsApp" } : null,
    settings.instagramUrl ? { href: settings.instagramUrl, label: "Instagram" } : null,
    settings.tiktokUrl ? { href: settings.tiktokUrl, label: "TikTok" } : null,
    settings.facebookUrl ? { href: settings.facebookUrl, label: "Facebook" } : null,
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <footer className="mt-auto bg-brand-ink text-white">
      <div className="border-b border-gold/25">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="max-w-md">
            <h2 className="font-serif text-3xl font-semibold">Join our community</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              New arrivals and collection notes from DREAM AFRICAN STORE.
            </p>
          </div>
          <p className="text-sm text-white/70">
            Prefer email?{" "}
            {settings.contactEmail ? (
              <Link href={`mailto:${settings.contactEmail}`} className="font-medium text-white underline underline-offset-2">
                Write to us
              </Link>
            ) : (
              <Link href="/contact" className="font-medium text-white underline underline-offset-2">
                Contact the store
              </Link>
            )}
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label="DREAM AFRICAN STORE">
            <Image src="/brand/mark.jpg" alt="" width={1024} height={1024} className="h-14 w-14 rounded-full object-cover" />
            <span className="text-sm font-semibold tracking-wide">DREAM AFRICAN STORE</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Contemporary clothes, shoes, and wigs for the United States.
          </p>
          {contactLinks.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              {contactLinks.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide uppercase">Shop</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>
              <Link href="/shop" className="hover:text-white">
                All products
              </Link>
            </li>
            {departments.map((department) => (
              <li key={department.slug}>
                <Link href={department.href} className="hover:text-white">
                  {department.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide uppercase">Customer care</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>
              <Link href="/contact" className="hover:text-white">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/shipping" className="hover:text-white">
                Shipping and pickup
              </Link>
            </li>
            <li>
              <Link href="/bag" className="hover:text-white">
                Cart
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide uppercase">Company</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>
              <span>{settings.marketCode === "US" ? "United States" : settings.marketCode}</span>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white">
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gold/25">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-white/55 sm:px-6">
          © {new Date().getFullYear()} DREAM AFRICAN STORE. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
