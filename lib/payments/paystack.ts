type InitializeResult = {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
};

type VerifiedTransaction = {
  status: string;
  amount: number;
  currency: string;
  id: number | string | null;
  raw: unknown;
};

function secret() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  return key;
}

export async function initializePaystackTransaction(input: {
  email: string;
  amountPesewas: number;
  reference: string;
  callbackUrl: string;
}): Promise<InitializeResult> {
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: String(input.amountPesewas),
      currency: "GHS",
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: ["card", "mobile_money"],
    }),
  });
  const body = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; access_code?: string; reference?: string };
  };
  if (!response.ok || !body.status || !body.data?.authorization_url || !body.data.access_code) {
    throw new Error(body.message || "Paystack could not start the payment.");
  }
  return {
    authorizationUrl: body.data.authorization_url,
    accessCode: body.data.access_code,
    reference: body.data.reference || input.reference,
  };
}

export async function verifyPaystackTransaction(reference: string): Promise<VerifiedTransaction> {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secret()}` },
      cache: "no-store",
    },
  );
  const body = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: { status?: string; amount?: number; currency?: string; id?: number | string };
  };
  if (!response.ok || !body.status || !body.data) {
    throw new Error(body.message || "Paystack could not verify the payment.");
  }
  return {
    status: body.data.status || "pending",
    amount: Number(body.data.amount),
    currency: body.data.currency || "",
    id: body.data.id ?? null,
    raw: body.data,
  };
}
