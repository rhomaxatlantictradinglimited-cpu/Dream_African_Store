"use client";

import { useEffect, useState } from "react";
import { checkPayment } from "@/app/store-actions";
import { writeBag } from "@/lib/bag";

export function PaymentPending({ reference }: { reference: string }) {
  const [message, setMessage] = useState("Confirming your payment");

  useEffect(() => {
    let stopped = false;
    async function tick() {
      try {
        const result = await checkPayment(reference);
        if (stopped) return;
        if (result.status === "paid" && "redirectTo" in result && result.redirectTo) {
          writeBag([]);
          window.location.assign(result.redirectTo);
          return;
        }
        if (result.status === "failed") setMessage("The payment failed. You can return to your cart and try again.");
        else if (result.status === "cancelled") setMessage("The payment was canceled. Reserved pieces have been released.");
        else if (result.status === "missing") setMessage("We could not find this payment.");
        else setMessage("Confirming your payment");
        if (result.status === "pending") window.setTimeout(tick, 2000);
      } catch {
        if (!stopped) window.setTimeout(tick, 3000);
      }
    }
    tick();
    return () => {
      stopped = true;
    };
  }, [reference]);

  return <p className="mt-4 text-lg" aria-live="polite">{message}</p>;
}
