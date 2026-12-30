const shades: Record<string, string> = {
  pink: "#f18ab0",
  blush: "#f4adbc",
  white: "#fffaf0",
  ivory: "#fff0d0",
  lavender: "#b89bec",
  lilac: "#c5a2e2",
  purple: "#9652c3",
  violet: "#7d54bb",
  blue: "#76afea",
  red: "#cf3854",
  rose: "#bc4169",
  yellow: "#ffd040",
  gold: "#e8ad3d",
  sage: "#93b394",
  green: "#679e77",
  kraft: "#cf9d6f",
  woven: "#eed1ba",
  peach: "#ffab87",
  coral: "#fa776b",
  burgundy: "#943052",
  orange: "#fc8525",
  black: "#40364a",
  cream: "#fff2d5",
};
export function tint(label: string) {
  for (const word of label.toLowerCase().split(/[^a-z]+/)) {
    if (Object.hasOwn(shades, word)) return shades[word];
  }
  return "#d9b8bc";
}

export function choiceName(group: string) {
  if (group === "wrap" || group === "ribbon")
    return group[0].toUpperCase() + group.slice(1) + " color";
  return group[0]?.toUpperCase() + group.slice(1).replaceAll("_", " ");
}

export type BouquetDesign = {
  blooms: { name: string; color: string; quantity: number; main?: boolean }[];
  wrap: string;
  ribbon: string;
};
export function designFor(
  blooms: BouquetDesign["blooms"],
  choices: { group_key: string; label: string }[],
): BouquetDesign {
  const get = (key: string) => choices.find((o) => o.group_key === key)?.label;
  return {
    blooms,
    wrap: get("wrap_color") || get("wrap") || "Kraft",
    ribbon: get("ribbon_color") || get("ribbon") || "Ivory",
  };
}

// Interleave different varieties. Large orders use a representative sample
// to bound drawing work and keep individual flowers legible.
export function sampleBlooms(blooms: BouquetDesign["blooms"]) {
  const main = blooms.find((b) => b.main);
  const ordered = main ? [main, ...blooms.filter((b) => b !== main)] : blooms;
  const sample: BouquetDesign["blooms"] = [];
  for (let layer = 0; layer < 25; layer++) {
    const before = sample.length;
    for (const flower of ordered) {
      if (flower.quantity > layer) sample.push(flower);
      if (sample.length === 25) return sample;
    }
    if (before === sample.length) break;
  }
  return sample;
}
