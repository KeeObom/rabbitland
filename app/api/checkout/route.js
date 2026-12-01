import { NextResponse } from "next/server";
import { hasSupabase, sb } from "@/lib/supabase";
import { hasPaystack, initializePayment, makeReference } from "@/lib/paystack";
import { getProductsForCheckout, getRabbitStages, getRabbitStockForCheckout } from "@/lib/catalog";
import { variantName, variantKey } from "@/lib/data/rabbit-stages";
import { deliveryOptions } from "@/lib/config";
import { ORDER_PREFIX } from "@/lib/fulfil";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function bad(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request) {
  if (!hasSupabase || !hasPaystack) {
    return bad(
      "Online payment isn't switched on yet. Please order through WhatsApp for now.",
      503
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return bad("Invalid request.");
  }

  const { items, customer = {}, delivery = {} } = body;

  // ── Validate customer + delivery ──
  const name = String(customer.name || "").trim();
  const email = String(customer.email || "").trim().toLowerCase();
  const phone = String(customer.phone || "").trim();
  if (!name || !EMAIL_RE.test(email) || phone.length < 7) {
    return bad("Please enter your name, a valid email and a phone number.");
  }

  const option = deliveryOptions.find((d) => d.id === delivery.method);
  if (!option) return bad("Please choose pickup or a delivery option.");
  const state = String(delivery.state || "").trim();
  const address = String(delivery.address || "").trim();
  if (option.needsAddress && (!state || address.length < 5)) {
    return bad("Please enter your state and delivery address.");
  }

  // ── Validate items against the live catalogue (never trust client prices) ──
  if (!Array.isArray(items) || items.length === 0) return bad("Your cart is empty.");

  // Group identical lines. Rabbits are keyed by breed + age group + sex.
  const wanted = new Map();
  for (const i of items) {
    const qty = Math.floor(Number(i.quantity));
    const slug = String(i.slug || "");
    if (!/^[a-z0-9-]{1,80}$/.test(slug) || !Number.isFinite(qty) || qty < 1 || qty > 1000) {
      return bad("One of the items in your cart is invalid.");
    }
    const stage = i.stage ? String(i.stage) : null;
    const sex = i.sex ? String(i.sex) : null;
    const key = stage ? variantKey(slug, stage, sex) : slug;
    const prev = wanted.get(key);
    wanted.set(key, { slug, stage, sex, quantity: (prev?.quantity || 0) + qty });
  }

  const slugs = [...new Set([...wanted.values()].map((w) => w.slug))];
  const [products, stages, rabbitStock] = await Promise.all([
    getProductsForCheckout(slugs),
    getRabbitStages({ fresh: true }),
    getRabbitStockForCheckout(slugs),
  ]);

  const lineItems = [];
  for (const [key, w] of wanted) {
    const p = products.find((x) => x.slug === w.slug);
    if (!p) return bad("An item in your cart is no longer available. Please refresh your cart.");

    if (p.category === "rabbits") {
      const stage = stages.find((s) => s.id === w.stage);
      if (!stage || !["buck", "doe"].includes(w.sex)) {
        return bad(`Please choose an age group and buck or doe for ${p.name} — remove it from your cart and add it again.`);
      }
      const name = variantName(p.name, stage, w.sex);
      const stock = rabbitStock[key]; // undefined/null = not counted
      if (stock !== undefined && stock !== null && w.quantity > stock) {
        return bad(stock === 0 ? `${name} has just sold out.` : `Only ${stock} of ${name} left — please reduce the quantity.`);
      }
      lineItems.push({
        key, slug: w.slug, name, price: stage.price, unit: "per rabbit",
        quantity: w.quantity, stage: stage.id, sex: w.sex,
      });
      continue;
    }

    if (p.stock !== null && p.stock !== undefined && w.quantity > p.stock) {
      return bad(
        p.stock === 0
          ? `${p.name} has just sold out.`
          : `Only ${p.stock} of ${p.name} left — please reduce the quantity.`
      );
    }
    lineItems.push({ key, slug: w.slug, name: p.name, price: p.price, unit: p.unit, quantity: w.quantity });
  }

  const subtotal = lineItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const deliveryFee = option.fee;
  const total = subtotal + deliveryFee;
  const reference = makeReference(ORDER_PREFIX);

  try {
    await sb("orders", {
      method: "POST",
      prefer: "return=minimal",
      body: {
        reference,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        delivery_method: option.id,
        delivery_state: option.needsAddress ? state : "Rivers",
        delivery_address: option.needsAddress ? address : null,
        notes: String(customer.notes || "").slice(0, 1000) || null,
        items: lineItems,
        subtotal,
        delivery_fee: deliveryFee,
        total,
      },
    });

    const payment = await initializePayment({
      email,
      amountNaira: total,
      reference,
      metadata: { type: "order", customer_name: name, phone },
    });

    return NextResponse.json({ authorizationUrl: payment.authorization_url, reference });
  } catch (err) {
    console.error(err);
    return bad("We couldn't start the payment. Please try again or order on WhatsApp.", 500);
  }
}
