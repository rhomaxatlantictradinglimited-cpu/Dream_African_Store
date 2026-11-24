import type { Metadata } from "next";
import { BagView } from "@/components/bag-view";

export const instant = false;
export const metadata: Metadata = { title: "Bag" };

export default function BagPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-5xl">Bag</h1>
      <div className="mt-8">
        <BagView />
      </div>
    </main>
  );
}
