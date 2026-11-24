import type { Metadata } from "next";
import { DemoPayment } from "@/components/demo-payment";

export const instant = false;
export const metadata: Metadata = { title: "Demo payment", robots: { index: false } };

export default function DemoPaymentPage() {
  return <DemoPayment />;
}
