"use client";

import { useEffect, useState } from "react";

/**
 * Quantity box with − / + buttons.
 * - While typing, the box may be empty or show any number (so backspace works).
 * - The number is checked when the customer leaves the box (or presses Enter):
 *   empty/0 → 1, above the limit → the limit, with a short note why.
 */
export default function QuantityInput({
  value,
  onChange,
  min = 1,
  max = 999,
  label = "Quantity",
  size = "md",
  maxNote, // message when the customer goes over max; defaults to "Only N available"
}) {
  const [draft, setDraft] = useState(String(value));
  const [note, setNote] = useState("");

  // Follow outside changes (e.g. switching rabbit age resets quantity to 1)
  useEffect(() => setDraft(String(value)), [value]);

  function commit(n) {
    let v = Number.isFinite(n) ? Math.floor(n) : min;
    if (v < min) v = min;
    if (v > max) {
      v = max;
      setNote(maxNote || `Only ${max} available`);
      setTimeout(() => setNote(""), 2500);
    }
    setDraft(String(v));
    if (v !== value) onChange(v);
  }

  function handleType(e) {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
    setDraft(digits);
    // Update right away when the number is already valid, so totals follow along
    const n = Number(digits);
    if (digits !== "" && n >= min && n <= max) onChange(n);
  }

  const btn =
    "w-8 h-full flex items-center justify-center text-forest-dark hover:bg-forest/5 disabled:opacity-30 disabled:cursor-not-allowed select-none";
  const h = size === "sm" ? "h-8" : "h-10";

  return (
    <div className="inline-flex flex-col items-start">
      <div className={`inline-flex items-stretch ${h} border border-forest/25 rounded-lg bg-white overflow-hidden`}>
        <button type="button" className={btn} onClick={() => commit(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
          −
        </button>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={draft}
          onChange={handleType}
          onBlur={() => commit(draft === "" ? min : Number(draft))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          onFocus={(e) => e.target.select()}
          aria-label={label}
          className="w-10 text-center font-mono text-sm border-x border-forest/15 outline-none focus:bg-cream"
        />
        <button type="button" className={btn} onClick={() => commit(value + 1)} disabled={value >= max} aria-label="Increase quantity">
          +
        </button>
      </div>
      {note && <span className="text-[0.7rem] text-gold-dark mt-1" role="status">{note}</span>}
    </div>
  );
}
