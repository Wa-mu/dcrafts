"use client";
import { useState } from "react";
import { money, type BasketEntry } from "@/lib/basket";
import { optionCost } from "@/lib/selection";
import { Button } from "./ui";

export type CounterVariant = {
  id: string;
  label: string;
  sku: string;
  price: number;
  available: number | null;
  lead: number;
  options: {
    id: string;
    label: string;
    group_key: string;
    price_delta_centavos: number;
  }[];
};
export function CounterPicker({
  variants,
  add,
}: {
  variants: CounterVariant[];
  add: (entry: BasketEntry) => void;
}) {
  const [query, setQuery] = useState("");
  const results = variants.filter((v) =>
    (v.sku + " " + v.label).toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <section className="box picker">
      <h2>Find a product</h2>
      <label>
        Product, variant or SKU
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="pick-results">
        {results.length === 0 && <p>No matching products.</p>}
        {results.map((v) => {
          const groups = [...new Set(v.options.map((o) => o.group_key))];
          return (
            <form
              className="pick-line"
              key={v.id}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const selected = v.options.filter((o) =>
                  data.getAll("choices").includes(o.id),
                );
                add({
                  label: v.label,
                  estimate:
                    v.price +
                    selected.reduce(
                      (sum, o) => sum + o.price_delta_centavos,
                      0,
                    ),
                  lead: v.lead,
                  choices: selected.map((o) => o.label),
                  line: {
                    variant: v.id,
                    quantity: 1,
                    options: selected.map((o) => o.id),
                  },
                });
              }}
            >
              <div className="row">
                <strong>{v.label}</strong>
                <span>
                  {groups.length ? "From " : ""}
                  {money(v.price + optionCost(v.options))}
                </span>
              </div>
              <small>
                {v.sku} ·{" "}
                {v.available === null
                  ? "Made to order"
                  : v.available === 0
                    ? "Sold out"
                    : v.available + " available"}
              </small>
              {groups.map((group) => (
                <label key={group}>
                  {group.replaceAll("_", " ")}
                  <select required name="choices" defaultValue="">
                    <option value="">Choose</option>
                    {v.options
                      .filter((o) => o.group_key === group)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label} (+{money(o.price_delta_centavos)})
                        </option>
                      ))}
                  </select>
                </label>
              ))}
              <Button
                tone="secondary"
                disabled={v.available === 0}
                aria-label={"Add " + v.label}
              >
                Add to sale
              </Button>
            </form>
          );
        })}
      </div>
      <details>
        <summary>Manual item</summary>
        <form
          className="fields"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const label = String(form.get("manual")).trim();
            const price = Math.round(Number(form.get("price")) * 100);
            if (!label || !Number.isSafeInteger(price) || price < 0) return;
            add({
              label,
              estimate: price,
              line: { manual: label, price, quantity: 1 },
            });
            e.currentTarget.reset();
          }}
        >
          <label>
            Item name
            <input name="manual" maxLength={120} required pattern=".*\S.*" />
          </label>
          <label>
            Price per item (₱)
            <input type="number" name="price" min="0" step=".01" required />
          </label>
          <Button>Add manual item</Button>
        </form>
      </details>
    </section>
  );
}
