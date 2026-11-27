"use client";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  id,
  label = "Quantity",
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  id?: string;
  label?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2">
      {label ? (
        <span id={id ? `${id}-label` : undefined} className="text-sm font-medium text-ink">
          {label}
        </span>
      ) : null}
      <div
        className="inline-flex items-stretch overflow-hidden rounded-full border border-gold/40 bg-white"
        role="group"
        aria-labelledby={id ? `${id}-label` : undefined}
      >
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="grid h-9 w-9 place-items-center text-lg font-medium text-ink transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-35"
        >
          −
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          readOnly
          value={value}
          aria-live="polite"
          className="w-10 border-x border-gold/30 bg-transparent text-center text-sm font-semibold text-ink outline-none"
        />
        <button
          type="button"
          aria-label="Increase quantity"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="grid h-9 w-9 place-items-center text-lg font-medium text-ink transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-35"
        >
          +
        </button>
      </div>
    </div>
  );
}
