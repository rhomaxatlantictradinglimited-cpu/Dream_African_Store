export const BAG_STORAGE_KEY = "das-bag";
export const BAG_EVENT = "das-bag-change";

export type BagLine = {
  variantId: string;
  quantity: number;
  seenPricePesewas: number;
};

export function parseBag(raw: string): BagLine[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const line = entry as Partial<BagLine>;
      if (typeof line.variantId !== "string" || typeof line.quantity !== "number") return [];
      return [
        {
          variantId: line.variantId,
          quantity: Math.max(1, Math.min(10, Math.floor(line.quantity))),
          seenPricePesewas:
            typeof line.seenPricePesewas === "number" ? line.seenPricePesewas : 0,
        },
      ];
    });
  } catch {
    return [];
  }
}

export function readBag(): BagLine[] {
  if (typeof window === "undefined") return [];
  return parseBag(window.localStorage.getItem(BAG_STORAGE_KEY) || "[]");
}

export function writeBag(lines: BagLine[]) {
  window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event(BAG_EVENT));
}

export function addBagLine(line: BagLine) {
  const lines = readBag();
  const existing = lines.find((item) => item.variantId === line.variantId);
  if (existing) {
    existing.quantity = Math.min(10, existing.quantity + line.quantity);
    existing.seenPricePesewas = line.seenPricePesewas;
  } else {
    lines.push(line);
  }
  writeBag(lines);
}
