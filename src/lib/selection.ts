import type { BasketEntry } from "./basket";
import type { Product } from "./store";

type Option = Pick<
  Product["customization_options"][number],
  "id" | "group_key" | "price_delta_centavos"
>;

// The shop requires one option from every active group. Include the least
// expensive remaining choices until the shopper has selected each one.
export function optionCost(
  options: Option[],
  selected: Record<string, string> = {},
) {
  const prices = new Map<string, number>();
  for (const option of options) {
    const group = option.group_key;
    if (
      Object.hasOwn(selected, group) &&
      selected[group] &&
      selected[group] !== option.id
    )
      continue;
    prices.set(
      group,
      Math.min(prices.get(group) ?? Infinity, option.price_delta_centavos),
    );
  }
  return Array.from(prices.values()).reduce((sum, cost) => sum + cost, 0);
}

export function displaySelection(product: Product) {
  const variants = product.product_variants;
  const available = variants.filter(
    (v) =>
      product.fulfillment_mode === "made_to_order" ||
      v.stock_on_hand > v.reserved_qty,
  );
  const display = available.length ? available : variants;
  const cheapest = [...display].sort(
    (a, b) => a.price_centavos - b.price_centavos,
  )[0];
  const price = cheapest
    ? cheapest.price_centavos + optionCost(product.customization_options)
    : Infinity;
  const variable =
    product.customization_options.length > 0 ||
    display.some((v) => v.price_centavos !== cheapest.price_centavos);
  return { cheapest, price, variable, available: available.length > 0 };
}

export function isStem(p: Product) {
  return (
    ["single-stems", "demo-stems"].includes(p.categories.slug) &&
    p.fulfillment_mode === "ready_made" &&
    !p.customization_options.length
  );
}

export function stemsInCart(items: BasketEntry[], id: string, edit?: number) {
  return items.reduce(
    (sum, { line }, i) =>
      i === edit
        ? sum
        : sum +
          line.quantity *
            (line.variant === id
              ? 1
              : (line.stems?.find((s) => s.variant === id)?.quantity ?? 0)),
    0,
  );
}

export function finishingVariant(product?: Product) {
  if (
    product?.slug !== "bouquet-finishing" ||
    product.fulfillment_mode !== "made_to_order" ||
    product.product_variants.length !== 1
  )
    return undefined;
  return product.product_variants[0];
}
