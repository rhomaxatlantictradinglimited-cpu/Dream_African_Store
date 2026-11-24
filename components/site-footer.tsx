import Link from "next/link";
import { loadSettings } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export async function SiteFooter() {
  await live();
  const { settings } = await loadSettings();
  const links = [
    settings.contactEmail ? { href: `mailto:${settings.contactEmail}`, label: settings.contactEmail } : null,
    settings.contactPhone ? { href: `tel:${settings.contactPhone.replace(/\s/g, "")}`, label: settings.contactPhone } : null,
    settings.whatsapp ? { href: `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`, label: "WhatsApp" } : null,
    settings.instagramUrl ? { href: settings.instagramUrl, label: "Instagram" } : null,
    settings.tiktokUrl ? { href: settings.tiktokUrl, label: "TikTok" } : null,
    settings.facebookUrl ? { href: settings.facebookUrl, label: "Facebook" } : null,
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted sm:px-6">
        <p className="leading-none">
          <span className="sr-only">DREAM AFRICAN STORE</span>
          <span aria-hidden="true" className="block font-display text-lg tracking-[0.18em] text-gold">DREAM</span>
          <span aria-hidden="true" className="mt-1 block font-display text-[0.62rem] tracking-[0.28em] text-plum">AFRICAN STORE</span>
        </p>
        <p>{settings.marketCode === "GH" ? "Ghana" : settings.marketCode}</p>
        {links.length > 0 ? (
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {links.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="hover:text-espresso">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </footer>
  );
}
