"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { formatNaira } from "@/lib/format";
import { whatsappLink } from "@/lib/config";
import { rabbitSexes, variantName, variantKey } from "@/lib/data/rabbit-stages";

// stock: { "weaner:buck": 3, ... }  missing/null = available (not counted), 0 = none
function stockOf(stock, stageId, sex) {
  const v = stock?.[`${stageId}:${sex}`];
  return v === undefined ? null : v;
}

export default function RabbitPurchasePanel({ product, stages, stock }) {
  const { addItem } = useCart();

  // Start on the first age group that has something available
  const available = (stageId, sex) => stockOf(stock, stageId, sex) !== 0;
  const firstStage = stages.find((s) => available(s.id, "buck") || available(s.id, "doe")) || stages[0];

  const [stageId, setStageId] = useState(firstStage?.id);
  const [sex, setSex] = useState(available(firstStage?.id, "doe") && !available(firstStage?.id, "buck") ? "doe" : "buck");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const stage = stages.find((s) => s.id === stageId) || stages[0];
  const left = stockOf(stock, stage.id, sex);
  const soldOut = left === 0;
  const max = left ?? 50;
  const name = variantName(product.name, stage, sex);
  const allSoldOut = stages.every((s) => !available(s.id, "buck") && !available(s.id, "doe"));

  function chooseStage(id) {
    setStageId(id);
    // If the chosen sex isn't available at this age, switch to the other one
    if (!available(id, sex)) {
      const other = sex === "buck" ? "doe" : "buck";
      if (available(id, other)) setSex(other);
    }
    setQty(1);
  }

  function handleAdd() {
    addItem(
      {
        key: variantKey(product.slug, stage.id, sex),
        slug: product.slug,
        name,
        price: stage.price,
        unit: "per rabbit",
        category: "rabbits",
        image: product.image,
        stock: left,
        stage: stage.id,
        sex,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  const waMessage = soldOut
    ? `Hello Rabbit Land! When will you have ${name} available?`
    : `Hello Rabbit Land! I'd like to order ${qty} × ${name} (${formatNaira(stage.price)} each).`;

  return (
    <div className="border border-forest/15 rounded-xl p-6 bg-white/60">
      {/* AGE GROUP */}
      <div className="font-mono text-xs uppercase tracking-widest text-gold-dark mb-2">1. Choose age</div>
      <div className="grid grid-cols-2 gap-2 mb-5">
        {stages.map((s) => {
          const none = !available(s.id, "buck") && !available(s.id, "doe");
          const active = s.id === stage.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => chooseStage(s.id)}
              className={`text-left rounded-lg border px-3 py-2.5 transition-colors ${
                active ? "border-gold bg-gold/10" : "border-forest/15 hover:border-forest/35"
              } ${none ? "opacity-50" : ""}`}
              aria-pressed={active}
            >
              <span className="block font-display text-forest-dark">{s.label}</span>
              <span className="block text-xs text-charcoal/60">{s.ageLabel}</span>
              <span className="block font-mono text-sm text-forest-dark mt-1">
                {none ? "Sold out" : formatNaira(s.price)}
              </span>
            </button>
          );
        })}
      </div>

      {/* SEX */}
      <div className="font-mono text-xs uppercase tracking-widest text-gold-dark mb-2">2. Buck or doe</div>
      <div className="grid grid-cols-2 gap-2 mb-5">
        {rabbitSexes.map((x) => {
          const n = stockOf(stock, stage.id, x.id);
          const active = x.id === sex;
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => { setSex(x.id); setQty(1); }}
              className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                active ? "border-gold bg-gold/10" : "border-forest/15 hover:border-forest/35"
              } ${n === 0 ? "opacity-50" : ""}`}
              aria-pressed={active}
            >
              <span className="block font-display text-forest-dark">{x.long}</span>
              <span className="block text-xs text-charcoal/60">
                {n === 0 ? "None available" : n !== null ? `${n} available` : "Available"}
              </span>
            </button>
          );
        })}
      </div>

      {/* SUMMARY + ADD */}
      <div className="flex items-end justify-between gap-3 border-t border-forest/10 pt-4 mb-4">
        <div>
          <div className="font-mono text-2xl text-forest-dark">{formatNaira(stage.price)}</div>
          <div className="text-xs text-charcoal/60">per rabbit · {stage.label.toLowerCase()}, {sex === "buck" ? "buck" : "doe"}</div>
        </div>
        {!soldOut && (
          <div className="flex items-center gap-2">
            <label htmlFor="qty" className="text-xs font-mono text-charcoal/60">Qty</label>
            <input
              id="qty"
              type="number"
              min={1}
              max={max}
              value={qty}
              onChange={(e) => setQty(Math.min(max, Math.max(1, Number(e.target.value) || 1)))}
              className="w-16 border border-forest/20 rounded px-2 py-1.5 text-sm font-mono"
            />
          </div>
        )}
      </div>

      {soldOut ? (
        <p className="text-sm text-charcoal/70 mb-2">
          {allSoldOut ? "This breed is sold out right now." : "That age and sex combination is sold out. Try another option above."}
        </p>
      ) : (
        <button
          onClick={handleAdd}
          className="w-full bg-forest hover:bg-forest-light text-cream font-mono text-sm uppercase tracking-wide rounded-full px-6 py-3 transition-colors"
        >
          {added ? "Added to cart ✓" : `Add to cart · ${formatNaira(stage.price * qty)}`}
        </button>
      )}

      <a
        href={whatsappLink(waMessage)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 w-full flex items-center justify-center gap-2 border border-[#25D366] text-forest-dark font-mono text-sm uppercase tracking-wide rounded-full px-6 py-3 hover:bg-[#25D366]/10 transition-colors"
      >
        {soldOut ? "Ask about availability on WhatsApp" : "Order on WhatsApp"}
      </a>

      {added && (
        <Link href="/cart" className="block text-center mt-4 text-sm underline underline-offset-4 text-forest-dark hover:text-gold-dark">
          Go to cart
        </Link>
      )}

      <p className="text-xs text-charcoal/55 mt-4 leading-relaxed">
        Same price for bucks and does. Pay securely online with Paystack. Pickup in Port Harcourt or delivery nationwide.
      </p>
    </div>
  );
}
