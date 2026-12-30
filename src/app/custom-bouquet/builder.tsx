"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Flower2, Plus, Minus, ShoppingBag, X } from "lucide-react";
import { money, readBasket, type BasketEntry } from "@/lib/basket";
import { useBasket, saveBasket } from "@/components/use-basket";
import { Button } from "@/components/ui";

type Stem = {
  id: string;
  name: string;
  price: number;
  available: number;
  color: string | null;
  image?: string;
  lead: number;
};
type Finish = {
  id: string;
  price: number;
  lead: number;
  options: {
    id: string;
    group_key: string;
    label: string;
    price_delta_centavos: number;
  }[];
};
type Props = { stems: Stem[]; finish: Finish; edit?: number; initial: string };

export function BouquetBuilder(props: Props) {
  const { items, loaded } = useBasket();
  if (!loaded && props.edit !== undefined)
    return <p role="status">Loading your bouquet…</p>;
  const original = props.edit === undefined ? undefined : items[props.edit];
  if (props.edit !== undefined && !original?.line.stems)
    return (
      <p>
        This bouquet is no longer in the cart.{" "}
        <Link href="/custom-bouquet">Start a new bouquet</Link>
      </p>
    );
  return <Picker {...props} items={items} original={original} />;
}
function Picker({
  stems,
  finish,
  initial,
  edit,
  items,
  original,
}: Props & { items: BasketEntry[]; original?: BasketEntry }) {
  const router = useRouter();
  const [prior] = useState(original);
  const copies = prior?.line.quantity ?? 1;
  const groups = [...new Set(finish.options.map((o) => o.group_key))].sort(
    (a, b) => Number(b === "wrap") - Number(a === "wrap"),
  );
  const [picks, setPicks] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      prior?.line.stems?.map((s) => [s.variant, s.quantity]) ??
        stems
          .filter((s) => s.id === initial && s.available)
          .map((s) => [s.id, 1]),
    ),
  );
  const [options, setOptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      groups.map((group) => {
        const pool = finish.options.filter((o) => o.group_key === group);
        return [
          group,
          (pool.find((o) => prior?.line.options?.includes(o.id)) ?? pool[0]).id,
        ];
      }),
    ),
  );
  const [query, setQuery] = useState("");
  const [color, setColor] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = stems.filter((s) => picks[s.id] > 0);
  const choices = finish.options.filter((o) => o.id === options[o.group_key]);
  const count = selected.reduce((sum, s) => sum + picks[s.id], 0);
  const total =
    selected.reduce((sum, s) => sum + s.price * picks[s.id], 0) +
    choices.reduce((sum, o) => sum + o.price_delta_centavos, finish.price);
  const lead = Math.max(finish.lead, ...selected.map((s) => s.lead));
  const visible = stems.filter(
    (s) =>
      (!color || color === s.color) &&
      (s.name + " " + (s.color || ""))
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function limit(stem: Stem) {
    const used = items.reduce(
      (sum, { line }, i) =>
        i === edit
          ? sum
          : sum +
            line.quantity *
              (line.variant === stem.id
                ? 1
                : (line.stems?.find((s) => s.variant === stem.id)?.quantity ??
                  0)),
      0,
    );
    return Math.max(
      0,
      Math.floor(Math.min(99, stem.available - used) / copies),
    );
  }
  function change(id: string, qty: number) {
    setPicks({ ...picks, [id]: qty });
    setError("");
  }
  const unavailable = selected.find((s) => picks[s.id] > limit(s));
  const missing = Object.keys(picks).filter(
    (id) => picks[id] && !stems.some((s) => s.id === id),
  );
  return (
    <div className="bouquet-layout">
      <section aria-label="Choose individual stems" id="stems">
        <p>
          Mix and match individual pipe-cleaner flowers. Choose a wrap and
          ribbon for the whole bouquet.
        </p>
        <div className="filters">
          <label>
            Find a flower
            <input
              type="search"
              placeholder="Search stems"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            Color
            <select value={color} onChange={(e) => setColor(e.target.value)}>
              <option value="">All colors</option>
              {[...new Set(stems.map((s) => s.color))]
                .sort()
                .map((c) => c && <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="row">
          <strong>
            {visible.length} {visible.length === 1 ? "flower" : "flowers"}
          </strong>
          {(color || query) && (
            <Button
              tone="quiet"
              type="button"
              onClick={() => {
                setColor("");
                setQuery("");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
        {!visible.length && <p>No flowers match. Try another name or color.</p>}
        <div className="stem-grid">
          {visible.map((stem) => {
            const n = picks[stem.id] || 0,
              max = limit(stem);
            return (
              <article key={stem.id} className="stem-card" data-picked={n > 0}>
                {stem.image ? (
                  <Image
                    unoptimized
                    width={320}
                    height={350}
                    src={stem.image}
                    alt={stem.name + " pipe-cleaner stem"}
                  />
                ) : (
                  <Flower2 aria-hidden />
                )}
                <h3>{stem.name}</h3>
                <small>{money(stem.price)} / stem</small>
                <div className="stem-counter">
                  {n > 0 ? (
                    <>
                      <button
                        type="button"
                        aria-label={"Remove one " + stem.name}
                        onClick={() => change(stem.id, n - 1)}
                      >
                        <Minus size={17} />
                      </button>
                      <strong>{n}</strong>
                      <button
                        type="button"
                        aria-label={"Add one " + stem.name}
                        disabled={n >= max}
                        onClick={() => change(stem.id, n + 1)}
                      >
                        <Plus size={17} />
                      </button>
                    </>
                  ) : (
                    <Button
                      tone="secondary"
                      type="button"
                      aria-label={"Add " + stem.name}
                      disabled={!max}
                      onClick={() => change(stem.id, 1)}
                    >
                      {max ? (
                        <>
                          <Plus size={16} />
                          Add
                        </>
                      ) : stem.available ? (
                        "In cart"
                      ) : (
                        "Sold out"
                      )}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <form
        method="post"
        className="box fields bouquet-summary"
        id="arrangement"
        onSubmit={(e) => {
          e.preventDefault();
          if (!count || missing.length || unavailable || saving) return;
          const cart = readBasket();
          if (
            JSON.stringify(cart) !== JSON.stringify(items) ||
            JSON.stringify(prior) !== JSON.stringify(original)
          ) {
            setError("Your cart changed. Reopen this bouquet from the cart.");
            return;
          }
          const entry: BasketEntry = {
            label:
              "Custom bouquet · " + count + (count === 1 ? " stem" : " stems"),
            estimate: total,
            lead,
            choices: [
              ...selected.map((s) => picks[s.id] + " × " + s.name),
              ...choices.map((o) => o.label),
            ],
            line: {
              variant: finish.id,
              quantity: copies,
              stems: selected.map((s) => ({
                variant: s.id,
                quantity: picks[s.id],
              })),
              options: choices.map((o) => o.id),
              message: String(
                new FormData(e.currentTarget).get("message") || "",
              ).trim(),
            },
          };
          if (edit === undefined) cart.push(entry);
          else cart[edit] = entry;
          if (!saveBasket(cart)) {
            setError("Allow site storage to save your bouquet.");
            return;
          }
          setSaving(true);
          router.push("/cart");
        }}
      >
        <div className="row">
          <h2>Your bouquet</h2>
          <span>
            {count} {count === 1 ? "stem" : "stems"}
          </span>
        </div>
        {!count && (
          <p className="empty-stems">
            <Flower2 aria-hidden />
            Add your first stem to begin.
          </p>
        )}
        {count > 0 && (
          <div className="stem-list">
            {selected.map((s) => (
              <div className="stem-row" key={s.id}>
                {s.image && (
                  <Image
                    unoptimized
                    width={44}
                    height={44}
                    alt=""
                    src={s.image}
                  />
                )}
                <span>
                  {picks[s.id]} × {s.name}
                </span>
                <strong>{money(s.price * picks[s.id])}</strong>
                <button
                  type="button"
                  aria-label={"Remove all " + s.name}
                  onClick={() => change(s.id, 0)}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
        {missing.length > 0 && (
          <p role="alert">
            A selected stem is no longer listed.{" "}
            <Button
              type="button"
              tone="quiet"
              onClick={() =>
                setPicks(
                  Object.fromEntries(selected.map((s) => [s.id, picks[s.id]])),
                )
              }
            >
              Remove unavailable stems
            </Button>
          </p>
        )}
        {unavailable && (
          <p role="alert">
            Only {limit(unavailable)} of {unavailable.name} available per
            bouquet. Reduce the count or remove it.
          </p>
        )}
        {finish.price > 0 && <p>Assembly {money(finish.price)}</p>}
        {groups.map((group) => (
          <label key={group} className="finish-option">
            {group.replaceAll("_", " ")}
            <select
              value={options[group]}
              onChange={(e) =>
                setOptions({ ...options, [group]: e.target.value })
              }
            >
              {finish.options
                .filter((o) => o.group_key === group)
                .map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.label} ·{" "}
                    {o.price_delta_centavos
                      ? "+" + money(o.price_delta_centavos)
                      : "Included"}
                  </option>
                ))}
            </select>
          </label>
        ))}
        <label>
          Gift message (optional)
          <textarea
            name="message"
            maxLength={250}
            rows={2}
            defaultValue={prior?.line.message}
          />
        </label>
        <div className="row" aria-live="polite">
          <strong>{copies > 1 ? copies + " bouquets" : "Bouquet total"}</strong>
          <strong>{money(count ? total * copies : 0)}</strong>
        </div>
        <small>
          {lead
            ? lead + (lead === 1 ? " day" : " days") + " to prepare"
            : "Ready today"}{" "}
          · Choose your date at checkout.
        </small>
        {error && <p role="alert">{error}</p>}
        <Button
          disabled={!count || !!unavailable || !!missing.length || saving}
        >
          <ShoppingBag size={18} />
          {edit === undefined ? "Add bouquet to cart" : "Save bouquet changes"}
        </Button>
        <a className="stem-back" href="#stems">
          Choose more stems
        </a>
      </form>
      <a href="#arrangement" className="button stem-jump">
        {count} {count === 1 ? "stem" : "stems"} ·{" "}
        {money(count ? total * copies : 0)} · Review bouquet
      </a>
    </div>
  );
}
