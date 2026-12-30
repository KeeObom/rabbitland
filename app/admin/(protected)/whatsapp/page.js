import { getWhatsAppStats } from "@/lib/admin-data";
import { formatDateTime } from "@/lib/format";

const SOURCE_LABELS = {
  bubble: "Green chat bubble",
  order: "“Order on WhatsApp” on a product",
  availability: "Asked about availability (sold out)",
  checkout: "Sent cart from checkout",
  training: "Training questions",
  "payment-help": "Help with a payment",
  contact: "Contact page",
  other: "Other",
};

function Box({ label, value, note }) {
  return (
    <div className="border border-forest/15 rounded-xl p-5 bg-white/70">
      <div className="font-mono text-[0.65rem] uppercase tracking-widest text-gold-dark">{label}</div>
      <div className="font-display text-3xl text-forest-dark mt-1">{value}</div>
      {note && <div className="text-xs text-charcoal/60 mt-1">{note}</div>}
    </div>
  );
}

function Ranked({ title, rows, label = (k) => k, empty }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section>
      <h2 className="font-display text-xl text-forest-dark mb-3">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-charcoal/55">{empty}</p>
      ) : (
        <ul className="border border-forest/15 rounded-xl bg-white/70 divide-y divide-forest/10">
          {rows.map(([key, n]) => (
            <li key={key} className="px-4 py-2.5">
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate">{label(key)}</span>
                <span className="font-mono shrink-0">{n}</span>
              </div>
              <div className="h-1 bg-forest/10 rounded mt-1.5">
                <div className="h-1 bg-gold rounded" style={{ width: `${(n / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function WhatsAppTapsPage() {
  const s = await getWhatsAppStats();

  if (!s) {
    return (
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl text-forest-dark mb-3">WhatsApp taps</h1>
        <p className="text-charcoal/70">
          Counting hasn't started yet. In Supabase, run{" "}
          <code className="font-mono text-sm bg-white px-1.5 py-0.5 rounded">supabase/migrations/004_whatsapp_taps.sql</code>{" "}
          in the SQL Editor, then taps will show here.
        </p>
      </div>
    );
  }

  const maxDay = Math.max(1, ...s.days.map((d) => d.count));

  return (
    <div>
      <h1 className="font-display text-3xl text-forest-dark mb-2">WhatsApp taps</h1>
      <p className="text-sm text-charcoal/65 mb-8 max-w-2xl">
        Every time someone taps a WhatsApp button on the website. A tap opens WhatsApp with a message ready,
        so it's a good measure of chats started, though some people may not press send.
      </p>

      <div className="grid grid-cols-3 gap-4 mb-10 max-w-2xl">
        <Box label="Today" value={s.today} />
        <Box label="Last 7 days" value={s.last7} />
        <Box label="Last 30 days" value={s.last30} />
      </div>

      <section className="mb-10">
        <h2 className="font-display text-xl text-forest-dark mb-3">Last 14 days</h2>
        <div className="border border-forest/15 rounded-xl bg-white/70 p-5">
          <div className="flex items-end gap-1.5 h-32">
            {s.days.map((d) => (
              <div key={d.day} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d.day}: ${d.count}`}>
                <span className="text-[0.65rem] font-mono text-charcoal/60 mb-1">{d.count || ""}</span>
                <div className="w-full bg-forest rounded-t" style={{ height: `${(d.count / maxDay) * 100}%`, minHeight: d.count ? 4 : 0 }} />
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 mt-2">
            {s.days.map((d) => (
              <span key={d.day} className="flex-1 text-center text-[0.6rem] font-mono text-charcoal/50">
                {new Date(d.day).getUTCDate()}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-3 gap-8 mb-10">
        <Ranked title="Which button" rows={s.bySource} label={(k) => SOURCE_LABELS[k] || k} empty="No taps yet." />
        <Ranked title="Most asked about" rows={s.byProduct} empty="No product-specific taps yet." />
        <Ranked title="From which page" rows={s.byPage} empty="No taps yet." />
      </div>

      <section className="max-w-3xl">
        <h2 className="font-display text-xl text-forest-dark mb-3">Most recent</h2>
        {s.recent.length === 0 ? (
          <p className="text-sm text-charcoal/55">No taps in the last 30 days.</p>
        ) : (
          <ul className="border border-forest/15 rounded-xl bg-white/70 divide-y divide-forest/10">
            {s.recent.map((r, i) => (
              <li key={i} className="px-4 py-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2 text-xs text-charcoal/55 mb-1">
                  <span>{SOURCE_LABELS[r.source] || r.source} · {r.page}</span>
                  <span>{formatDateTime(r.created_at)}</span>
                </div>
                <div className="text-charcoal/80 whitespace-pre-line">{r.message || "—"}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
