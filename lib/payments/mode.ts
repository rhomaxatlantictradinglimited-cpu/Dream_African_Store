export function paymentMode() {
  return process.env.PAYMENT_MODE === "paystack" ? "paystack" : "demo";
}

export function demoPaymentsEnabled() {
  return paymentMode() === "demo" && process.env.NODE_ENV !== "production";
}
