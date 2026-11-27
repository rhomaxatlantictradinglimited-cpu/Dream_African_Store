"use client";

import { useState } from "react";
import { applyDemoPayment } from "@/app/store-actions";
import { writeBag } from "@/lib/bag";
import { primaryClass, quietClass } from "@/components/styles";

export function DemoPayment() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function choose(outcome: "success" | "failed" | "pending" | "abandoned") {
    setPending(true);
    const result = await applyDemoPayment(outcome);
    setPending(false);
    if (result && "redirectTo" in result && result.redirectTo) {
      writeBag([]);
      window.location.assign(result.redirectTo);
      return;
    }
    if (result && "message" in result && result.message) setMessage(result.message);
    if (result && "error" in result && result.error) setMessage(result.error);
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Demo payment</p>
      <h1 className="mt-3 font-serif text-5xl font-semibold text-ink">No charge is made</h1>
      <p className="mt-4 leading-relaxed text-muted">
        This screen stands in for card payment while you are developing. It is disabled in production. Choose an outcome to finish the order.
      </p>
      <div className="mt-8 grid gap-3">
        <button type="button" className={primaryClass} disabled={pending} onClick={() => choose("success")}>
          Mark payment successful
        </button>
        <button type="button" className={quietClass} disabled={pending} onClick={() => choose("failed")}>
          Mark payment failed
        </button>
        <button type="button" className={quietClass} disabled={pending} onClick={() => choose("pending")}>
          Leave payment pending
        </button>
        <button type="button" className={quietClass} disabled={pending} onClick={() => choose("abandoned")}>
          Cancel payment
        </button>
      </div>
      {message ? <p className="mt-6 text-sm" role="status">{message}</p> : null}
    </main>
  );
}
