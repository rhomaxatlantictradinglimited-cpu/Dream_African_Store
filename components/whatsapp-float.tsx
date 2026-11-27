import Link from "next/link";
import { loadSettings } from "@/lib/catalog/load";
import { live } from "@/lib/request";

export async function WhatsappFloat() {
  await live();
  const { settings } = await loadSettings();
  if (!settings.whatsapp) return null;
  const digits = settings.whatsapp.replace(/\D/g, "");
  if (!digits) return null;

  return (
    <Link
      href={`https://wa.me/${digits}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 bottom-24 z-40 grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition hover:scale-105 lg:bottom-6"
    >
      <WhatsAppIcon />
    </Link>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="currentColor">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2Zm5.78 14.1c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11a13.3 13.3 0 0 1-5.8-3.85 9.1 9.1 0 0 1-1.9-3.1c-.2-.6.02-1.2.36-1.55.3-.32.72-.4.97-.4h.72c.23 0 .54-.1.74.56l.8 1.94c.1.24.05.48-.1.66l-.38.45c-.16.18-.34.34-.15.66.2.32.9 1.48 1.93 2.4 1.32 1.18 2.43 1.55 2.75 1.72.32.16.5.14.69-.08l.9-1.2c.18-.24.41-.2.69-.12l2 .93c.28.13.46.2.53.32.07.12.07.68-.17 1.36Z" />
    </svg>
  );
}
