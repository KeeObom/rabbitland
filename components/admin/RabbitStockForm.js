import { saveRabbitStock } from "@/app/admin/actions";
import SubmitButton from "./SubmitButton";

// stock: { "weaner:buck": 3, ... }
export default function RabbitStockForm({ slug, stages, stock }) {
  const value = (stageId, sex) => {
    const v = stock?.[`${stageId}:${sex}`];
    return v === null || v === undefined ? "" : v;
  };

  return (
    <form action={saveRabbitStock} id="stock" className="max-w-3xl mb-12 scroll-mt-6">
      <input type="hidden" name="slug" value={slug} />
      <h2 className="font-display text-xl text-forest-dark mb-1">Stock</h2>
      <p className="text-sm text-charcoal/65 mb-4">
        How many you have of each. Type <strong>0</strong> for none, or leave a box <strong>empty</strong> to show it as
        available without counting. Stock goes down automatically when someone pays.
      </p>
      <div className="border border-forest/15 rounded-xl bg-white/70 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-left font-mono text-[0.65rem] uppercase tracking-widest text-charcoal/55 border-b border-forest/10">
            <tr>
              <th className="px-4 py-3">Age group</th>
              <th className="px-4 py-3">Bucks (male)</th>
              <th className="px-4 py-3">Does (female)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {stages.map((st) => (
              <tr key={st.id}>
                <td className="px-4 py-3">
                  <span className="block text-forest-dark font-medium">{st.label}</span>
                  <span className="block text-xs text-charcoal/55">{st.ageLabel}</span>
                </td>
                {["buck", "doe"].map((sex) => (
                  <td key={sex} className="px-4 py-3">
                    <input
                      name={`stock_${st.id}_${sex}`}
                      inputMode="numeric"
                      defaultValue={value(st.id, sex)}
                      placeholder="Not counted"
                      aria-label={`${st.label} ${sex}s in stock`}
                      className="w-28 border border-forest/20 rounded px-2 py-1.5 font-mono bg-white"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <SubmitButton>Save stock</SubmitButton>
      </div>
    </form>
  );
}
