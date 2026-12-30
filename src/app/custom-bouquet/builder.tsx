"use client";
import { choiceName, designFor } from "@/lib/bouquet";
import { BouquetPreview } from "@/components/bouquet-preview";
import { ColorSelect } from "@/components/color-select";
import { useState } from "react";
import { stemsInCart } from "@/lib/selection";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Flower2, Plus, Minus, ShoppingBag, X } from "lucide-react";
import { money, readBasket, type BasketEntry } from "@/lib/basket";
import { useBasket, saveBasket } from "@/components/use-basket";
import { Button } from "@/components/ui";

type Stem = {
  product: string;
  label: string;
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
type Props = {
  stems: Stem[];
  finish: Finish;
  edit?: number;
  count: number;
  initial: string;
};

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
  return (
    <Picker {...props} loaded={loaded} items={items} original={original} />
  );
}
function Picker({
  stems,
  finish,
  initial,
  count: initialCount,
  edit,
  items,
  loaded,
  original,
}: Props & { loaded: boolean; items: BasketEntry[]; original?: BasketEntry }) {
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
          .map((s) => [s.id, Math.min(initialCount, s.available)]),
    ),
  );
  const [mainId, setMainId] = useState(
    prior?.line.main_variant ?? prior?.line.stems?.[0]?.variant ?? initial,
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
  const [variants, setVariants] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      stems.filter((s) => picks[s.id]).map((s) => [s.product, s.id]),
    ),
  );
  const [query, setQuery] = useState("");
  const [color, setColor] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = stems.filter((s) => picks[s.id] > 0);
  const main = selected.find((s) => s.id === mainId) ?? selected[0];
  const choices = finish.options.filter((o) => o.id === options[o.group_key]);
  const design = designFor(
    selected.map((s) => ({
      name: s.name,
      main: s.id === main.id,
      color: s.color || s.label,
      quantity: picks[s.id],
    })),
    choices,
  );
  const count = selected.reduce((sum, s) => sum + picks[s.id], 0);
  const total =
    selected.reduce((sum, s) => sum + s.price * picks[s.id], 0) +
    choices.reduce((sum, o) => sum + o.price_delta_centavos, finish.price);
  const lead = Math.max(finish.lead, ...selected.map((s) => s.lead));
  const families = new Map<string, Stem[]>();
  for (const stem of stems) {
    const family = families.get(stem.product) ?? [];
    family.push(stem);
    families.set(stem.product, family);
  }
  const visible = [...families.values()].flatMap((family) => {
    const matches = family.filter(
      (s) =>
        (!color || color === s.color) &&
        (s.name + " " + (s.color || s.label))
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
    if (!matches.length) return [];
    return [
      matches.find((s) => s.id === variants[family[0].product]) ??
        matches.find((s) => picks[s.id]) ??
        matches.find((s) => limit(s) > 0) ??
        matches[0],
    ];
  });
  function limit(stem: Stem) {
    const used = stemsInCart(items, stem.id, edit);
    return Math.max(
      0,
      Math.floor(Math.min(99, stem.available - used) / copies),
    );
  }
  function change(id: string, qty: number) {
    if (qty > 0 && !main) setMainId(id);
    if (qty === 0 && main?.id === id)
      setMainId(selected.find((s) => s.id !== id)?.id ?? "");
    setPicks({ ...picks, [id]: qty });
    setError("");
  }
  const unavailable = selected.find((s) => picks[s.id] > limit(s));
  const missing = Object.keys(picks).filter(
    (id) => picks[id] && !stems.some((s) => s.id === id),
  );
  return (
    <div className="bouquet-layout" inert={!loaded} aria-busy={!loaded}>
      <section aria-label="Choose individual stems" id="stems">
        <p>
          Choose a color, then add a stem. Switch colors to mix shades of the
          same flower.
        </p>
        <small>
          Photos show the original shades. Review your colors in the bouquet
          illustration.
        </small>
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
            Filter by color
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
            const family = families.get(stem.product)!;
            return (
              <article
                key={stem.product}
                className="stem-card"
                data-picked={family.some((s) => picks[s.id])}
              >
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
                <ColorSelect
                  compact
                  label={stem.name + " flower color"}
                  value={stem.id}
                  items={family.map((s) => ({
                    id: s.id,
                    label:
                      (s.color || s.label) +
                      (picks[s.id] ? " × " + picks[s.id] : "") +
                      (!s.available ? " · Sold out" : ""),
                    color: s.color,
                  }))}
                  onChange={(id) => {
                    setVariants({ ...variants, [stem.product]: id });
                    const next = family.find((s) => s.id === id);
                    if (color && next?.color !== color) setColor("");
                    if (
                      !stem.name
                        .toLowerCase()
                        .includes(query.trim().toLowerCase())
                    )
                      setQuery("");
                  }}
                />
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
        <a href="#arrangement" className="button stem-jump">
          {count} {count === 1 ? "stem" : "stems"} ·{" "}
          {money(count ? total * copies : 0)} · Review bouquet
        </a>
      </section>
      <form
        method="post"
        className="box fields bouquet-summary"
        id="arrangement"
        onSubmit={(e) => {
          e.preventDefault();
          if (!main || !count || missing.length || unavailable || saving)
            return;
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
            design,
            estimate: total,
            lead,
            choices: [
              "Main flower · " +
                main.name +
                " (" +
                (main.color || main.label) +
                ")",
              ...selected.map(
                (s) =>
                  picks[s.id] + " × " + s.name + " · " + (s.color || s.label),
              ),
              ...choices.map((o) => choiceName(o.group_key) + " · " + o.label),
            ],
            line: {
              variant: finish.id,
              main_variant: main.id,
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
        {main && (
          <div className="main-flower">
            <ColorSelect
              label="Main flower"
              value={main.id}
              onChange={setMainId}
              items={selected.map((s) => ({
                id: s.id,
                color: s.color,
                label: s.name + " · " + (s.color || s.label),
              }))}
            />
            <small>
              {selected.length === 1
                ? "Add another flower or shade to choose which goes in the center."
                : "Choose the flower to feature in the center. The price stays the same."}
            </small>
          </div>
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
                  {picks[s.id]} × {s.name} · {s.color || s.label}
                </span>
                <strong>{money(s.price * picks[s.id])}</strong>
                <button
                  type="button"
                  aria-label={
                    "Remove all " + s.name + " " + (s.color || s.label)
                  }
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
            Only {limit(unavailable)} of {unavailable.name} (
            {unavailable.color || unavailable.label}) available per bouquet.
            Reduce the count or remove it.
          </p>
        )}
        {finish.price > 0 && <p>Assembly {money(finish.price)}</p>}
        {groups.map((group) => (
          <div key={group} className="finish-option">
            <ColorSelect
              label={choiceName(group)}
              value={options[group]}
              onChange={(id) => setOptions({ ...options, [group]: id })}
              items={finish.options
                .filter((o) => o.group_key === group)
                .map((o) => ({
                  id: o.id,
                  label:
                    o.label +
                    " · " +
                    (o.price_delta_centavos
                      ? "+" + money(o.price_delta_centavos)
                      : "Included"),
                }))}
            />
          </div>
        ))}
        {count > 0 && <BouquetPreview design={design} />}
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
    </div>
  );
}
