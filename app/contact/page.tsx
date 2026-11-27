import type { Metadata } from "next";
import Link from "next/link";
import { loadSettings } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export const instant = false;
export const metadata: Metadata = {
  title: "Contact",
  description: "Contact DREAM AFRICAN STORE.",
};

export default async function ContactPage() {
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
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Customer care</p>
      <h1 className="mt-2 font-serif text-5xl font-semibold text-ink">Contact</h1>
      {links.length > 0 ? (
        <ul className="mt-8 space-y-3 text-sm">
          {links.map((link) => (
            <li key={link.label}>
              <Link href={link.href} className="hover:text-plum">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-sm leading-relaxed text-muted">
          Contact details will appear here when the owner adds them in Settings.
        </p>
      )}
      <p className="mt-8 text-sm">
        <Link href="/shipping" className="underline">
          Shipping and pickup
        </Link>
      </p>
    </main>
  );
}
