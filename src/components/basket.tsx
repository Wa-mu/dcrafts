"use client";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  money,
  type BasketEntry,
  type Quote,
  type Line,
  readBasket,
  confirmsMainFlowers,
} from "@/lib/basket";
import { review, submit } from "@/app/checkout/actions";
import { saveBasket, useBasket } from "./use-basket";
import { Button } from "./ui";
import { BouquetPreview } from "./bouquet-preview";
import { Quantity } from "./quantity";
import { CounterPicker, type CounterVariant } from "./counter-picker";

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}
function estimatedDate(days: number) {
  const manilaDay = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Manila",
  }).format(new Date());
  const date = new Date(manilaDay + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
type OrderRequest = {
  lines: Line[];
  source: string;
  method: string;
  payment: string;
  date: string;
  name: string;
  phone: string;
  address: string;
  discount: number;
  tendered: number;
  reference: string;
};
type Review = {
  payload: OrderRequest;
  quote: Quote;
  key: string;
  items: BasketEntry[];
};
async function orderKey(payload: OrderRequest, quote: Quote) {
  const hashBytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify([payload, quote])),
  );
  const hash = Array.from(new Uint8Array(hashBytes)).join(".");
  const stored = sessionStorage.getItem("dcrafts-submit");
  const previous = stored ? JSON.parse(stored) : null;
  if (previous?.hash === hash) return previous.key as string;
  const key = crypto.randomUUID();
  sessionStorage.setItem("dcrafts-submit", JSON.stringify({ hash, key }));
  return key;
}
type Props = {
  mode: "cart" | "checkout" | "staff";
  variants?: CounterVariant[];
  fee?: number | null;
  transfers?: boolean;
};
export function Basket({
  mode,
  variants = [],
  fee = null,
  transfers = false,
}: Props) {
  const staff = mode === "staff";
  const customer = useBasket();
  const [staffItems, setStaffItems] = useState<BasketEntry[]>([]);
  const items = staff ? staffItems : customer.items;
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [reviewed, setReviewed] = useState<Review | null>(null);
  const checked = reviewed?.items === items ? reviewed : null;
  const [method, setMethod] = useState("pickup");
  const [payment, setPayment] = useState("cash");
  const [cash, setCash] = useState("");
  const [discount, setDiscount] = useState("");
  const [minimum, setMinimum] = useState("");
  const [fieldError, setFieldError] = useState("");
  const feedback = useRef<HTMLParagraphElement>(null);
  const reviewPanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (busy) return;
    if (notice) {
      const input = feedback.current
        ?.closest("form")
        ?.elements.namedItem(fieldError);
      if (input instanceof HTMLElement) input.focus();
      else feedback.current?.focus();
    } else if (checked) reviewPanel.current?.focus();
  }, [busy, notice, fieldError, checked]);
  const router = useRouter();
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const estimated = items.reduce(
    (sum, x) => sum + x.estimate * x.line.quantity,
    0,
  );
  const total =
    checked?.quote.total ??
    estimated +
      (method === "delivery" ? (fee ?? 0) : 0) -
      Math.round(Number(discount) * 100);
  const change = Math.round(Number(cash) * 100) - total;
  const earliest =
    minimum || estimatedDate(Math.max(0, ...items.map((x) => x.lead ?? 0)));
  function fieldFeedback(name: string) {
    return fieldError === name ? (
      <span className="notice" role="alert">
        {notice}
      </span>
    ) : null;
  }
  function resetReview() {
    setReviewed(null);
    setNotice("");
    setFieldError("");
  }
  function update(next: BasketEntry[]) {
    resetReview();
    setMinimum("");
    if (staff) setStaffItems(next);
    else if (!saveBasket(next))
      setNotice("Allow site storage to update your cart.");
  }
  function maxQty(item: BasketEntry) {
    return Math.min(
      99,
      variants.find((v) => v.id === item.line.variant)?.available ?? 99,
    );
  }
  function add(entry: BasketEntry) {
    const prior = items.find(
      (x) => entry.line.variant && x.line.variant === entry.line.variant,
    );
    if (!prior) {
      update([...items, entry]);
      return;
    }
    if (
      JSON.stringify(prior.line.options) !== JSON.stringify(entry.line.options)
    ) {
      setNotice("Remove the original variant before changing its options.");
      return;
    }
    if (prior.line.quantity >= maxQty(prior)) {
      setNotice("All available units are in the basket.");
      return;
    }
    update(
      items.map((x) =>
        x === prior
          ? { ...x, line: { ...x.line, quantity: x.line.quantity + 1 } }
          : x,
      ),
    );
  }
  async function handleOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || !online) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (name: string) => String(data.get(name) || "").trim();
    function fail(message: string, name = "") {
      setNotice(message);
      setFieldError(name);
    }
    lock.current = true;
    setBusy(true);
    setNotice("");
    setFieldError("");
    let saved = false;
    try {
      if (checked) {
        const result = await submit(
          checked.payload,
          checked.quote,
          checked.key,
        );
        if (!result.id) {
          setReviewed(null);
          const error = result.error || "Unable to save this order.";
          const target = error.includes("date")
            ? "date"
            : error.includes("reference")
              ? "reference"
              : error.includes("cash")
                ? "cash"
                : "";
          fail(error, target);
          return;
        }
        saved = true;
        if (!staff && JSON.stringify(readBasket()) === JSON.stringify(items))
          saveBasket([]);
        sessionStorage.removeItem("dcrafts-submit");
        router.replace("/account/orders/" + result.id);
        return;
      }
      const payload: OrderRequest = {
        lines: items.map((i) => i.line),
        source: field("source") || "website",
        method,
        payment,
        date: field("date"),
        name: field("name"),
        phone: field("phone"),
        address: field("address"),
        discount: Math.round(Number(discount) * 100),
        tendered: payment === "cash" ? Math.round(Number(cash) * 100) : 0,
        reference: field("reference"),
      };
      if (!staff && !payload.name) {
        fail("Enter the recipient’s name.", "name");
        return;
      }
      if (!staff && !/^[+0-9 ()-]{7,24}$/.test(payload.phone)) {
        fail("Enter a phone number with 7 to 24 characters.", "phone");
        return;
      }
      if (method === "delivery" && payload.address.length < 8) {
        fail("Enter the full delivery address.", "address");
        return;
      }
      const result = await review(payload);
      if (!result.quote) {
        const message = result.error || "Check your order and try again.";
        fail(message, message.includes("Discount") ? "discount" : "");
        return;
      }
      const quote = result.quote;
      if (!confirmsMainFlowers(payload.lines, quote)) {
        fail(
          "We couldn’t confirm your main flower. Your cart is saved. Please try again later.",
        );
        return;
      }
      setMinimum(quote.earliest);
      if (payload.date < quote.earliest) {
        fail("Select " + quote.earliest + " or a later date.", "date");
        return;
      }
      if (staff && payment === "cash" && payload.tendered < quote.total) {
        fail(
          "Cash is short by " + money(quote.total - payload.tendered) + ".",
          "cash",
        );
        return;
      }
      const key = await orderKey(payload, quote);
      setReviewed({ quote, payload, key, items });
    } catch {
      fail("Connection interrupted. Retry with the same order details.");
    } finally {
      if (!saved) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  if (!staff && !customer.loaded) return <p role="status">Loading basket…</p>;
  return (
    <>
      {staff && <Link href="/admin">Studio overview</Link>}
      <h1>
        {staff ? "Counter sale" : mode === "cart" ? "Your cart" : "Checkout"}
      </h1>
      {!online && mode !== "cart" && (
        <p role="alert">
          You’re offline. Reconnect before submitting the order.
        </p>
      )}
      <div className={staff ? "counter-layout" : "basket-layout"}>
        {staff && (
          <fieldset disabled={busy}>
            <CounterPicker variants={variants} add={add} />
          </fieldset>
        )}
        <section className="box basket-lines">
          <h2>{staff ? "Sale items" : "Order summary"}</h2>
          {!items.length ? (
            <p>
              Your basket is empty.{" "}
              {!staff && <Link href="/shop">Browse flowers</Link>}
            </p>
          ) : (
            <>
              <fieldset disabled={busy}>
                {items.map((item, index) => (
                  <div
                    className="basket-line"
                    key={
                      item.line.stems
                        ? "bouquet-" + index
                        : item.line.variant || index
                    }
                  >
                    <div className="row">
                      <strong>{item.label}</strong>
                      <strong>
                        {money(item.line.quantity * item.estimate)}
                      </strong>
                    </div>
                    <small>
                      {[
                        ...(item.choices || []),
                        money(item.estimate) + " each",
                      ].join(" · ")}
                    </small>
                    {item.design && <BouquetPreview design={item.design} />}
                    {item.line.message && (
                      <small>Gift message · {item.line.message}</small>
                    )}
                    <div className="row">
                      {item.line.stems && mode === "cart" && (
                        <Link href={"/custom-bouquet?edit=" + index}>
                          Edit bouquet
                        </Link>
                      )}
                      <Quantity
                        name={item.label}
                        value={item.line.quantity}
                        max={maxQty(item)}
                        onChange={(quantity) =>
                          update(
                            items.map((x, j) =>
                              j === index
                                ? { ...x, line: { ...x.line, quantity } }
                                : x,
                            ),
                          )
                        }
                      />
                      <button
                        type="button"
                        className="text-button"
                        aria-label={"Remove " + item.label}
                        onClick={() =>
                          update(items.filter((_, i) => index !== i))
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </fieldset>
              <div className="row subtotal">
                Estimated subtotal <strong>{money(estimated)}</strong>
              </div>
              {staff && (
                <div className="counter-total">
                  <div className="row">
                    {checked ? "Reviewed total" : "Estimated total"}{" "}
                    <strong>{money(total)}</strong>
                  </div>
                  {payment === "cash" && cash !== "" && (
                    <p aria-live="polite">
                      {change < 0
                        ? "Cash short by " + money(-change)
                        : "Change due " + money(change)}
                    </p>
                  )}
                </div>
              )}
              {mode === "cart" && (
                <div className="actions">
                  <Link className="button primary" href="/checkout">
                    Continue to checkout
                  </Link>
                  <Link href="/shop">Keep shopping</Link>
                </div>
              )}
            </>
          )}
          {mode === "cart" && notice && <p role="alert">{notice}</p>}
        </section>
        {mode !== "cart" && items.length > 0 && (
          <form
            className="box order-form"
            onChange={resetReview}
            onSubmit={handleOrder}
          >
            <h2>{staff ? "Sale details" : "Delivery or pickup"}</h2>
            <fieldset className="fields" disabled={busy}>
              {staff && (
                <label>
                  Sales channel
                  <select name="source">
                    <option value="pos">Counter</option>
                    <option value="instagram">Instagram</option>
                  </select>
                </label>
              )}
              <label>
                Recipient name{staff ? " (optional)" : ""}
                <input
                  aria-invalid={fieldError === "name"}
                  name="name"
                  autoComplete={staff ? "off" : "name"}
                  required={!staff}
                  maxLength={120}
                />
                {fieldFeedback("name")}
              </label>
              <label>
                Phone{staff ? " (optional)" : ""}
                <input
                  type="tel"
                  name="phone"
                  aria-invalid={fieldError === "phone"}
                  autoComplete={staff ? "off" : "tel"}
                  required={!staff}
                  maxLength={24}
                />
                {fieldFeedback("phone")}
              </label>
              <label>
                Fulfillment
                <select
                  value={method}
                  onChange={(e) => {
                    setMethod(e.target.value);
                    if (e.target.value === "delivery") setPayment("transfer");
                  }}
                >
                  <option value="pickup">Pickup</option>
                  {fee !== null && (
                    <option value="delivery">Delivery · {money(fee)}</option>
                  )}
                </select>
              </label>
              <label hidden={method !== "delivery"}>
                Delivery address
                <textarea
                  name="address"
                  aria-invalid={fieldError === "address"}
                  autoComplete={staff ? "off" : "street-address"}
                  disabled={method !== "delivery"}
                  required={method === "delivery"}
                  minLength={8}
                  maxLength={500}
                />
                {fieldFeedback("address")}
              </label>
              <label>
                Requested date
                <input
                  type="date"
                  name="date"
                  min={earliest}
                  defaultValue={staff ? earliest : undefined}
                  required
                  aria-invalid={fieldError === "date"}
                  aria-describedby="date-hint"
                />
                <span className="hint" id="date-hint">
                  Earliest estimated date · {earliest} (Manila)
                </span>
                {fieldFeedback("date")}
              </label>
              <label>
                Payment method
                <select
                  name="payment"
                  value={payment}
                  onChange={(e) => setPayment(e.target.value)}
                >
                  {method === "pickup" && (
                    <option value="cash">
                      {staff ? "Cash" : "Cash on pickup"}
                    </option>
                  )}
                  {transfers && (
                    <option value="transfer">Merchant transfer</option>
                  )}
                </select>
              </label>
              {staff && (
                <>
                  <label>
                    Discount (₱)
                    <input
                      type="number"
                      min="0"
                      step=".01"
                      name="discount"
                      aria-invalid={fieldError === "discount"}
                      inputMode="decimal"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                    />
                    {fieldFeedback("discount")}
                  </label>
                  {payment === "cash" ? (
                    <label>
                      Cash received (₱)
                      <input
                        aria-invalid={fieldError === "cash"}
                        name="cash"
                        type="number"
                        step=".01"
                        inputMode="decimal"
                        min="0"
                        required
                        value={cash}
                        onChange={(e) => setCash(e.target.value)}
                      />
                      {fieldFeedback("cash")}
                    </label>
                  ) : (
                    <label>
                      Verified transfer reference
                      <input
                        name="reference"
                        aria-invalid={fieldError === "reference"}
                        required
                        pattern="[A-Za-z0-9\-]{4,80}"
                        title="4–80 letters, digits or hyphens"
                      />
                      {fieldFeedback("reference")}
                    </label>
                  )}
                </>
              )}
            </fieldset>
            {checked && (
              <section
                ref={reviewPanel}
                className="review reveal"
                tabIndex={-1}
                aria-label="Review order"
              >
                <h2>Review order</h2>
                {checked.quote.subtotal !== estimated && (
                  <p className="notice">
                    Prices changed. Check the new total before confirming.
                  </p>
                )}
                {checked.quote.items.map((line, i) => (
                  <div className="row" key={i}>
                    <span>
                      {line.name} × {line.quantity}
                      {line.customization?.main_flower && (
                        <small>Main flower</small>
                      )}
                    </span>
                    <strong>{money(line.unit * line.quantity)}</strong>
                  </div>
                ))}
                <p>
                  {method === "delivery" ? "Delivery" : "Pickup"} ·{" "}
                  {checked.payload.date}
                </p>
                <p>
                  Delivery fee {money(checked.quote.fee)} · Discount{" "}
                  {money(checked.quote.discount)}
                </p>
                <div className="row subtotal">
                  Reviewed total<strong>{money(checked.quote.total)}</strong>
                </div>
                {staff && payment === "cash" && (
                  <p>Change due {money(change)}</p>
                )}
              </section>
            )}
            <p
              ref={feedback}
              tabIndex={-1}
              role="alert"
              hidden={!notice || !!fieldError}
            >
              {!fieldError && notice}
            </p>
            <Button disabled={busy || !online} aria-busy={busy}>
              {busy
                ? "Processing…"
                : checked
                  ? staff
                    ? "Confirm sale"
                    : "Confirm order"
                  : "Review current prices"}
            </Button>
          </form>
        )}
        {staff && !items.length && notice && <p role="alert">{notice}</p>}
      </div>
    </>
  );
}
