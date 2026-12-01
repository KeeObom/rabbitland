import { getRabbitStages } from "@/lib/catalog";
import { saveRabbitStages } from "@/app/admin/actions";
import Notice from "@/components/admin/Notice";
import SubmitButton from "@/components/admin/SubmitButton";

const input = "w-full border border-forest/20 rounded px-3 py-2 bg-white text-sm";

export default async function RabbitPricesPage({ searchParams }) {
  const stages = await getRabbitStages({ fresh: true });

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl text-forest-dark mb-2">Rabbit prices</h1>
      <p className="text-sm text-charcoal/65 mb-6">
        One price per age group, the same for every breed and for bucks and does. Changes show on the site straight away.
      </p>
      <Notice searchParams={searchParams} />

      <form action={saveRabbitStages} key={JSON.stringify(stages)}>
        <div className="border border-forest/15 rounded-xl bg-white/70 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-left font-mono text-[0.65rem] uppercase tracking-widest text-charcoal/55 border-b border-forest/10">
              <tr>
                <th className="px-4 py-3">Age group</th>
                <th className="px-4 py-3">Age shown to customers</th>
                <th className="px-4 py-3">Price (₦)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest/10">
              {stages.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <input name={`label_${s.id}`} defaultValue={s.label} className={input} aria-label="Age group name" />
                  </td>
                  <td className="px-4 py-3">
                    <input name={`age_${s.id}`} defaultValue={s.ageLabel} className={input} aria-label={`${s.label} age`} />
                  </td>
                  <td className="px-4 py-3">
                    <input name={`price_${s.id}`} defaultValue={s.price} inputMode="numeric" className={`${input} font-mono`} aria-label={`${s.label} price`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <SubmitButton>Save prices</SubmitButton>
        </div>
      </form>
    </div>
  );
}
