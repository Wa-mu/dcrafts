"use client";
import { ColorSelect } from "./color-select";
import { choiceName, designFor } from "@/lib/bouquet";
import { BouquetPreview } from "./bouquet-preview";
import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/store";
import { optionCost, isStem, stemsInCart } from "@/lib/selection";
import { money, readBasket } from "@/lib/basket";
import { saveBasket, useBasket } from "./use-basket";
import { Quantity } from "./quantity";
import { Button } from "./ui";
import Link from "next/link";

export function Configure({
  product,
  initialVariant,
  canMix,
}: {
  product: Product;
  initialVariant?: string;
  canMix: boolean;
}) {
  const { product_variants: variants, customization_options: options } =
    product;
  const made = product.fulfillment_mode === "made_to_order";
  const ordered = [...variants].sort(
    (a, b) => a.price_centavos - b.price_centavos || a.sku.localeCompare(b.sku),
  );
  const first =
    ordered.find((v) => v.id === initialVariant) ??
    ordered.find((v) => made || v.stock_on_hand > v.reserved_qty) ??
    ordered[0];
  const [variant, setVariant] = useState(first?.id);
  const { items } = useBasket();
  const stem = isStem(product);
  const [requested, setQty] = useState(1);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const selected = variants.find((v) => v.id === variant);
  if (!selected) return <p className="notice">Currently unavailable.</p>;
  const groups = [...new Set(options.map((o) => o.group_key))];
  const chosen = options.filter((o) => choices[o.group_key] === o.id);
  const price = selected.price_centavos + optionCost(options, choices);
  const available = made
    ? 99
    : Math.min(99, selected.stock_on_hand - selected.reserved_qty);
  const remaining = stem
    ? Math.max(0, available - stemsInCart(items, selected.id))
    : available;
  const qty = Math.min(requested, remaining || 1);
  const name = product.name + " / " + selected.label;
  const days = product.lead_time_days;
  const flowerColor = chosen.find((o) => o.group_key === "flower_color")?.label;
  const design =
    flowerColor && chosen.length === groups.length
      ? designFor(
          Array.from(
            {
              length: Math.min(
                25,
                Number(selected.label.match(/(\d+) stems?/i)?.[1] || 1),
              ),
            },
            (_, i) => ({
              name: product.name,
              color:
                flowerColor === "Mixed colors"
                  ? ["Pink", "Yellow", "Red", "Blue", "White"][i % 5]
                  : flowerColor,
              quantity: 1,
            }),
          ),
          chosen,
        )
      : undefined;
  return (
    <form
      className="stack configure"
      onFocus={(event) => {
        const control = event.target;
        const bar = event.currentTarget.querySelector(".purchase");
        if (!bar || bar.contains(control) || !control.matches(":focus-visible"))
          return;
        if (
          control.getBoundingClientRect().bottom >
          bar.getBoundingClientRect().top
        ) {
          control.scrollIntoView({ block: "center" });
        }
      }}
      onChange={() => setStatus("")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!remaining || qty > remaining) return;
        const message = String(
          new FormData(e.currentTarget).get("message") || "",
        ).trim();
        const basket = readBasket();
        if (stem && stemsInCart(basket, selected.id) + qty > available) {
          setStatus(
            "Your cart has changed. Check your stem count before adding more.",
          );
          return;
        }
        const existing = basket.find((b) => b.line.variant === selected.id);
        const optionIds = chosen.map((o) => o.id).sort();
        if (
          existing &&
          (JSON.stringify([...(existing.line.options || [])].sort()) !==
            JSON.stringify(optionIds) ||
            (existing.line.message || "") !== message)
        ) {
          setStatus(
            "This variant is already in your cart with different details. Remove it first to replace its options.",
          );
          return;
        }
        const quantity = qty + (existing?.line.quantity || 0);
        if (quantity > available) {
          setStatus(
            "Your cart already contains " +
              (existing?.line.quantity || 0) +
              ". You can order up to " +
              available +
              " of this variant.",
          );
          return;
        }
        const entry = {
          line: { variant: selected.id, quantity, options: optionIds, message },
          label: name,
          estimate: price,
          choices: chosen.map((o) => choiceName(o.group_key) + " · " + o.label),
          design,
          lead: days,
        };
        if (existing) basket[basket.indexOf(existing)] = entry;
        else basket.push(entry);
        setStatus(
          saveBasket(basket)
            ? "Added to your cart."
            : "Allow site storage to save your cart.",
        );
      }}
    >
      {(!stem || ordered.length > 1) && (
        <ColorSelect
          label={
            stem
              ? "Flower color"
              : made
                ? "Flower variant"
                : "Size and flower color"
          }
          value={variant}
          onChange={(id) => {
            setVariant(id);
            if (!stem) setQty(1);
          }}
          items={ordered.map((v) => ({
            id: v.id,
            color: v.color,
            label:
              v.label +
              (v.color && !v.label.toLowerCase().includes(v.color.toLowerCase())
                ? " · " + v.color
                : "") +
              " · " +
              money(v.price_centavos) +
              (!made && v.stock_on_hand <= v.reserved_qty ? " · Sold out" : ""),
          }))}
        />
      )}
      {stem && (
        <fieldset>
          <legend>Choose your stems</legend>
          <div className="stem-sizes">
            {[1, 5, 10].map((n) => (
              <button
                key={n}
                type="button"
                disabled={remaining < n}
                aria-pressed={remaining > 0 && qty === n}
                onClick={() => {
                  setQty(n);
                  setStatus("");
                }}
              >
                <strong>{n === 1 ? "1 stem" : n + " stems"}</strong>
                <span>{money(price * n)}</span>
              </button>
            ))}
          </div>
          {ordered.length > 1 && (
            <small className="mt-2">
              The photo shows the original shade. Your stems will be{" "}
              {selected.color || selected.label}.
            </small>
          )}
          {canMix && remaining > 0 && (
            <>
              <Link
                className="button secondary mt-3 w-full"
                href={"/custom-bouquet?stem=" + selected.id + "&count=" + qty}
              >
                Mix &amp; customize your bouquet
              </Link>
              <small>
                Start with {qty} {qty === 1 ? "stem" : "stems"} and add other
                flowers, wrapping and ribbon. Enter your gift message in the
                builder.
              </small>
            </>
          )}
        </fieldset>
      )}
      {groups.length > 0 && (
        <fieldset className="fields">
          <legend>Required choices</legend>
          {groups.map((g) => (
            <ColorSelect
              key={g}
              label={choiceName(g)}
              value={choices[g] || ""}
              placeholder="Choose an option"
              onChange={(id) => setChoices({ ...choices, [g]: id })}
              items={options
                .filter((o) => o.group_key === g)
                .map((o) => ({
                  id: o.id,
                  label:
                    o.label +
                    (o.price_delta_centavos > 0
                      ? " (+" + money(o.price_delta_centavos) + ")"
                      : ""),
                }))}
            />
          ))}
        </fieldset>
      )}
      {design && <BouquetPreview design={design} />}
      <label>
        Gift message <span className="hint">(optional)</span>
        <textarea name="message" rows={2} maxLength={250} />
      </label>
      <div className="row">
        <div>
          <strong>{stem ? "Stem count" : selected.label}</strong>
          <small>
            {made
              ? "Made to order"
              : available
                ? remaining
                  ? remaining +
                    (remaining < available ? " more available" : " available")
                  : "All available stems in cart"
                : "Sold out"}{" "}
            ·{" "}
            {days
              ? days + (days === 1 ? " day" : " days") + " to prepare"
              : "Ready today"}
          </small>
        </div>
        {remaining > 0 && (
          <Quantity
            name={name}
            value={qty}
            max={remaining}
            onChange={(value) => {
              setQty(value);
              setStatus("");
            }}
          />
        )}
      </div>
      <div className="purchase">
        <div className="row">
          <span>
            {chosen.length < groups.length
              ? "Starting total"
              : "Estimated total"}
          </span>
          <strong aria-live="polite">{money(price * qty)}</strong>
        </div>
        <Button disabled={!remaining}>
          <ShoppingBag size={18} aria-hidden="true" />
          {remaining ? "Add to cart" : available ? "All in cart" : "Sold out"}
        </Button>
      </div>
      <div className="row">
        <p role="status">{status}</p>
        <Link href="/cart">View cart</Link>
      </div>
    </form>
  );
}
