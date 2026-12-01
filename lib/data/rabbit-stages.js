// Fallback age groups and prices — used only when Supabase isn't configured.
// Live prices are in the `rabbit_stages` table (Admin → Rabbit prices).

export const rabbitStages = [
  { id: "weaner", label: "Weaner", ageLabel: "6–8 weeks", price: 15000, sortOrder: 1 },
  { id: "grower", label: "Grower", ageLabel: "2–4 months", price: 20000, sortOrder: 2 },
  { id: "mature", label: "Mature", ageLabel: "5–6 months", price: 35000, sortOrder: 3 },
  { id: "older", label: "Older", ageLabel: "Over 6 months", price: 45000, sortOrder: 4 },
];

export const rabbitSexes = [
  { id: "buck", label: "Buck", long: "Buck (male)" },
  { id: "doe", label: "Doe", long: "Doe (female)" },
];

/** Cart / order line name, e.g. "Dutch — Weaner (6–8 weeks), Doe" */
export function variantName(breedName, stage, sex) {
  const s = rabbitSexes.find((x) => x.id === sex);
  return `${breedName} — ${stage.label} (${stage.ageLabel}), ${s ? s.label : sex}`;
}

export const variantKey = (slug, stageId, sex) => `${slug}:${stageId}:${sex}`;
