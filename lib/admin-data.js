// Database reads for the admin area (server-only, always fresh — no cache).
import { sb } from "@/lib/supabase";

export const ORDER_STATUSES = ["pending", "paid", "processing", "dispatched", "completed", "cancelled"];

// Tabs on the Orders page
export const ORDER_VIEWS = {
  todo: { label: "To handle", statuses: ["paid", "processing"] },
  dispatched: { label: "Dispatched", statuses: ["dispatched"] },
  completed: { label: "Completed", statuses: ["completed"] },
  abandoned: { label: "Unpaid / abandoned", statuses: ["pending"] },
  cancelled: { label: "Cancelled", statuses: ["cancelled"] },
  all: { label: "All", statuses: null },
};

const PAID_STATUSES = "(paid,processing,dispatched,completed)";

export async function listOrders(view = "todo") {
  const v = ORDER_VIEWS[view] || ORDER_VIEWS.todo;
  const filter = v.statuses ? `&status=in.(${v.statuses.join(",")})` : "";
  return sb(`orders?select=*${filter}&order=created_at.desc&limit=200`);
}

export async function getOrder(reference) {
  const rows = await sb(`orders?select=*&reference=eq.${encodeURIComponent(reference)}&limit=1`);
  return rows[0] || null;
}

export async function listProducts() {
  return sb("products?select=*&order=category.asc,sort_order.asc,name.asc");
}

export async function getProductRow(slug) {
  const rows = await sb(`products?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`);
  return rows[0] || null;
}

export async function listSessions() {
  return sb("training_sessions?select=*&order=starts_at.desc");
}

export async function getSessionRow(slug) {
  const rows = await sb(`training_sessions?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`);
  return rows[0] || null;
}

export async function listRegistrations(sessionId) {
  return sb(
    `training_registrations?select=*&session_id=eq.${sessionId}&status=eq.paid&order=created_at.asc`
  );
}

export async function listMessages(showHandled = false) {
  const filter = showHandled ? "" : "&handled=eq.false";
  return sb(`contact_messages?select=*${filter}&order=created_at.desc&limit=200`);
}

export async function getDashboardStats() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const rabbitLow = sb(
    "rabbit_stock?select=product_slug,stage,sex,stock,products(name)&stock=not.is.null&stock=lte.2&order=stock.asc"
  ).catch(() => []); // table may not exist before migration 002

  const waTaps = sb(`whatsapp_taps?select=id&created_at=gte.${monthStart.toISOString()}&limit=10000`).catch(() => null);

  const [todo, monthOrders, messages, products, sessions, rabbits, wa] = await Promise.all([
    sb("orders?select=reference,total,status,customer_name,created_at&status=in.(paid,processing)&order=created_at.asc"),
    sb(`orders?select=total&status=in.${PAID_STATUSES}&paid_at=gte.${monthStart.toISOString()}`),
    sb("contact_messages?select=id&handled=eq.false"),
    sb("products?select=slug,name,stock,category&active=eq.true&stock=not.is.null&stock=lte.5&order=stock.asc"),
    sb(`training_sessions?select=slug,title,starts_at,capacity,seats_taken&active=eq.true&starts_at=gte.${new Date().toISOString()}&order=starts_at.asc&limit=3`),
    rabbitLow,
    waTaps,
  ]);

  const sexLabel = { buck: "bucks", doe: "does" };
  const rabbitLowStock = rabbits.map((r) => ({
    slug: r.product_slug,
    name: `${r.products?.name || r.product_slug} — ${r.stage} ${sexLabel[r.sex] || r.sex}`,
    stock: r.stock,
  }));

  return {
    todo,
    monthRevenue: monthOrders.reduce((s, o) => s + o.total, 0),
    monthOrderCount: monthOrders.length,
    unreadMessages: messages.length,
    lowStock: [...rabbitLowStock, ...products],
    whatsappTaps: wa ? wa.length : null,
    upcomingSessions: sessions,
  };
}

// ── WhatsApp taps ─────────────────────────────────────────────

const lagosDay = (iso) =>
  new Date(new Date(iso).getTime() + 60 * 60 * 1000).toISOString().slice(0, 10); // Nigeria = UTC+1

// "2 × Dutch — Weaner (6–8 weeks), Doe (₦15,000 each)" → "Dutch"
function productsInMessage(message) {
  const names = [];
  const re = /\d+\s*×\s*([^\n•(]+?)(?:\s*\(|\n|$)/g;
  let m;
  while ((m = re.exec(message || ""))) names.push(m[1].split(" — ")[0].trim());
  const quoted = /"([^"]+)"/.exec(message || ""); // availability questions quote the name
  if (!names.length && quoted) names.push(quoted[1].split(" — ")[0].trim());
  const when = /have (.+?) available/.exec(message || "");
  if (!names.length && when) names.push(when[1].split(" — ")[0].trim());
  return names;
}

export async function getWhatsAppStats() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  let rows = [];
  try {
    rows = await sb(`whatsapp_taps?select=created_at,page,source,message&created_at=gte.${since}&order=created_at.desc&limit=10000`);
  } catch {
    return null; // migration 004 not run yet
  }

  const now = Date.now();
  const within = (r, days) => now - new Date(r.created_at).getTime() <= days * 24 * 60 * 60 * 1000;
  const today = lagosDay(new Date().toISOString());

  const count = (list, key) => {
    const map = new Map();
    for (const item of list) map.set(key(item), (map.get(key(item)) || 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };

  // Last 14 days, oldest first, including days with no taps
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = lagosDay(new Date(now - i * 24 * 60 * 60 * 1000).toISOString());
    days.push({ day: d, count: rows.filter((r) => lagosDay(r.created_at) === d).length });
  }

  return {
    today: rows.filter((r) => lagosDay(r.created_at) === today).length,
    last7: rows.filter((r) => within(r, 7)).length,
    last30: rows.length,
    days,
    bySource: count(rows, (r) => r.source),
    byPage: count(rows, (r) => r.page).slice(0, 10),
    byProduct: count(rows.flatMap((r) => productsInMessage(r.message).map((name) => ({ name }))), (x) => x.name).slice(0, 10),
    recent: rows.slice(0, 30),
  };
}
