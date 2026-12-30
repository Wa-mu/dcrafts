"use client";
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
    (a, b) => a.price_centavos - b.price_centavos,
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
          choices: chosen.map((o) => o.label),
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
        <label>
          Flower variant
          <select
            value={variant}
            onChange={(e) => {
              setVariant(e.target.value);
              setQty(1);
            }}
          >
            {ordered.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} · {money(v.price_centavos)}
                {!made && v.stock_on_hand <= v.reserved_qty
                  ? " · Sold out"
                  : ""}
              </option>
            ))}
          </select>
        </label>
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
            <label key={g}>
              {g.replaceAll("_", " ")}
              <select
                required
                value={choices[g] || ""}
                onChange={(e) =>
                  setChoices({ ...choices, [g]: e.target.value })
                }
              >
                <option value="">Choose an option</option>
                {options
                  .filter((o) => o.group_key === g)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                      {o.price_delta_centavos > 0
                        ? " (+" + money(o.price_delta_centavos) + ")"
                        : ""}
                    </option>
                  ))}
              </select>
            </label>
          ))}
        </fieldset>
      )}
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
