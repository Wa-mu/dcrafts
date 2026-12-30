import type { BouquetDesign } from "./bouquet";
export type Line = {
  variant?: string;
  main_variant?: string;
  stems?: { variant: string; quantity: number }[];
  quantity: number;
  options?: string[];
  message?: string;
  manual?: string;
  price?: number;
};
export type BasketEntry = {
  line: Line;
  label: string;
  estimate: number;
  choices?: string[];
  design?: BouquetDesign;
  lead?: number;
};
export type Quote = {
  items: {
    name: string;
    unit: number;
    quantity: number;
    variant?: string;
    customization?: { bouquet?: number; main_flower?: boolean };
  }[];
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
  earliest: string;
};
// During a rolling release an older database might ignore the designation.
// Match each reviewed flower to its own bouquet, even for repeated variants.
export function confirmsMainFlowers(lines: Line[], quote: Quote) {
  return lines
    .filter((line) => line.stems)
    .every(
      (line, index) =>
        !line.main_variant ||
        quote.items.some(
          (item) =>
            item.variant === line.main_variant &&
            item.customization?.bouquet === index + 1 &&
            item.customization?.main_flower === true,
        ),
    );
}

export const money = (value: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    value / 100,
  );
export const basketKey = "dcrafts-cart-v1";
export function parseBasket(raw: string | null): BasketEntry[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed)
      ? parsed
          .map((x) => {
            if (
              x?.line?.main_variant !== undefined &&
              (typeof x.line.main_variant !== "string" ||
                !Array.isArray(x.line.stems) ||
                !x.line.stems.some(
                  (s: { variant?: string }) =>
                    s?.variant === x.line.main_variant,
                ))
            )
              delete x.line.main_variant;
            // An outdated local preview must never prevent cart recovery.
            if (x?.design !== undefined && !validDesign(x.design))
              delete x.design;
            return x;
          })
          .filter(
            (x) =>
              typeof x?.label === "string" &&
              Number.isSafeInteger(x.estimate) &&
              x.estimate >= 0 &&
              (x.choices === undefined ||
                (Array.isArray(x.choices) &&
                  x.choices.every(
                    (label: unknown) => typeof label === "string",
                  ))) &&
              (x.lead === undefined ||
                (Number.isInteger(x.lead) && x.lead >= 0 && x.lead < 36500)) &&
              (x.line?.options === undefined ||
                (Array.isArray(x.line.options) &&
                  x.line.options.every(
                    (id: unknown) => typeof id === "string",
                  ))) &&
              typeof x.line?.variant === "string" &&
              (x.line.stems === undefined ||
                (Array.isArray(x.line.stems) &&
                  x.line.stems.length > 0 &&
                  x.line.stems.length <= 99 &&
                  x.line.stems.every(
                    (s: { variant?: unknown; quantity?: unknown }) =>
                      typeof s?.variant === "string" &&
                      typeof s.quantity === "number" &&
                      Number.isInteger(s.quantity) &&
                      s.quantity > 0 &&
                      s.quantity <= 99,
                  ))) &&
              Number.isInteger(x.line.quantity) &&
              x.line.quantity > 0,
          )
      : [];
  } catch {
    return [];
  }
}
export function deliveryFeeCentavos(setting: unknown): number | null {
  if (
    typeof setting === "object" &&
    setting !== null &&
    "delivery_centavos" in setting &&
    typeof (setting as { delivery_centavos?: unknown }).delivery_centavos ===
      "number" &&
    Number.isFinite(
      (setting as { delivery_centavos: number }).delivery_centavos,
    )
  ) {
    return (setting as { delivery_centavos: number }).delivery_centavos;
  }
  return null;
}
export function readBasket(): BasketEntry[] {
  try {
    return parseBasket(localStorage.getItem(basketKey));
  } catch {
    return [];
  }
}

function validDesign(value: BouquetDesign | null) {
  return (
    value &&
    typeof value.wrap === "string" &&
    typeof value.ribbon === "string" &&
    Array.isArray(value.blooms) &&
    value.blooms.length <= 99 &&
    value.blooms.every(
      (b) =>
        typeof b?.name === "string" &&
        typeof b.color === "string" &&
        (b.main === undefined || typeof b.main === "boolean") &&
        Number.isInteger(b.quantity) &&
        b.quantity >= 1 &&
        b.quantity <= 99,
    )
  );
}
