"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { Tables } from "@/lib/supabase/database.types";
import { deliveryFeeCentavos } from "@/lib/basket";
import { manage } from "./actions";

type StoreData = {
  categories: Pick<
    Tables<"categories">,
    "id" | "slug" | "name" | "is_active"
  >[];
  products: Pick<
    Tables<"products">,
    | "id"
    | "name"
    | "status"
    | "slug"
    | "category_id"
    | "description"
    | "lead_time_days"
    | "fulfillment_mode"
    | "featured"
    | "occasion_tags"
  >[];
  variants: Pick<
    Tables<"product_variants">,
    | "id"
    | "sku"
    | "label"
    | "stock_on_hand"
    | "reserved_qty"
    | "color"
    | "is_active"
    | "product_id"
    | "price_centavos"
  >[];
  settings: Pick<Tables<"store_settings">, "key" | "value">[];
  photos: Pick<Tables<"product_images">, "id" | "alt_text" | "product_id">[];
  options: Pick<
    Tables<"customization_options">,
    | "id"
    | "product_id"
    | "group_key"
    | "option_key"
    | "label"
    | "price_delta_centavos"
    | "active"
  >[];
  capacity: Pick<
    Tables<"production_capacity">,
    "date" | "max_units" | "booked_units"
  >[];
};
type Choice = [string, string];

function Select({
  label,
  name,
  options,
  value,
  blank,
  disabled,
  onChange,
}: {
  label: string;
  name: string;
  options: Choice[];
  value?: string;
  blank?: string;
  disabled?: boolean;
  onChange?: (id: string) => void;
}) {
  return (
    <label>
      {label}
      <select
        name={name}
        disabled={disabled}
        required={!blank}
        defaultValue={value}
        onChange={(e) => onChange?.(e.target.value)}
      >
        {blank && <option value="">{blank}</option>}
        {options.map(([id, title]) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
}
function NameSlug({ name, slug }: { name?: string; slug?: string }) {
  return (
    <>
      <label>
        Name
        <input required name="name" defaultValue={name} />
      </label>
      <label>
        URL slug
        <input
          required
          name="slug"
          pattern="[a-z0-9\-]+"
          title="Use lowercase letters, digits and hyphens"
          defaultValue={slug}
        />
      </label>
    </>
  );
}
function Active({ value = true }: { value?: boolean }) {
  return (
    <label>
      <input name="active" type="checkbox" defaultChecked={value} /> Active
    </label>
  );
}
function Editor({
  title,
  section,
  children,
  submit,
}: {
  title: string;
  section: string;
  children: ReactNode;
  submit: string;
}) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<"ok" | "error" | null>(null);
  const [confirmation, setConfirmation] = useState<{
    message: string;
    data: FormData;
  } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const inventoryKey = useRef("");
  useEffect(() => {
    if (feedback) result.current?.focus();
  }, [feedback]);
  async function save(data: FormData) {
    setConfirmation(null);
    setPending(true);
    setFeedback(null);
    try {
      const { ok } = await manage(data);
      setFeedback(ok ? "ok" : "error");
      if (ok && ["stock", "photo", "remove-photo"].includes(section)) {
        form.current?.reset();
        inventoryKey.current = "";
      }
    } catch {
      setFeedback("error");
    } finally {
      setPending(false);
    }
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const selected = (name: string) =>
      event.currentTarget.querySelector<HTMLSelectElement>(
        'select[name="' + name + '"]',
      )?.selectedOptions[0]?.text;
    let message = "";
    if (section === "product" && data.get("status") === "archived")
      message =
        "Archive " +
        data.get("name") +
        "? Shoppers will no longer see this product.";
    if (section === "stock") {
      inventoryKey.current ||= crypto.randomUUID();
      data.set("key", inventoryKey.current);
      const delta = Number(data.get("change"));
      message =
        "Adjust " +
        selected("variant") +
        " by " +
        (delta > 0 ? "+" : "") +
        delta +
        " units? This will be recorded in the inventory history.";
    }
    if (section === "remove-photo")
      message =
        "Remove " + selected("id") + " from the gallery and delete its photo?";
    if (message) setConfirmation({ data, message });
    else void save(data);
  }
  return (
    <details>
      <summary>{title}</summary>
      <form
        ref={form}
        className="editor"
        onSubmit={handleSubmit}
        onChange={() => {
          setFeedback(null);
          inventoryKey.current = "";
        }}
      >
        <input type="hidden" name="section" value={section} />
        <fieldset disabled={pending} className="fields">
          {children}
        </fieldset>
        <Button
          disabled={pending}
          aria-busy={pending}
          tone={
            section === "remove-photo"
              ? "danger"
              : section === "stock"
                ? "secondary"
                : "primary"
          }
        >
          {pending ? "Saving…" : submit}
        </Button>
        {feedback && (
          <p
            ref={result}
            tabIndex={-1}
            className={feedback === "ok" ? "success" : ""}
            role={feedback === "ok" ? "status" : "alert"}
          >
            {feedback === "ok"
              ? title + " saved."
              : "Couldn’t save changes. Check the entries and try again."}
          </p>
        )}
      </form>
      {confirmation && (
        <ConfirmDialog
          title={section === "product" ? "Archive product" : submit}
          description={confirmation.message}
          onConfirm={() => save(confirmation.data)}
          onCancel={() => setConfirmation(null)}
        />
      )}
    </details>
  );
}
const settingOptions: Choice[] = [
  ["fulfillment", "Delivery fee"],
  ["payment_instructions", "Merchant transfer instructions"],
  ["privacy", "Privacy policy"],
  ["terms", "Terms"],
  ["refund_policy", "Refund policy"],
];
export function Editors({
  categories,
  products,
  variants,
  options,
  photos,
  settings,
  capacity,
}: StoreData) {
  const [categoryId, setCategory] = useState("");
  const [productId, setProduct] = useState("");
  const [variantId, setVariant] = useState("");
  const [optionId, setOption] = useState("");
  const [setting, setSetting] = useState("fulfillment");
  const [date, setDate] = useState("");
  const category = categories.find((c) => c.id === categoryId);
  const product = products.find((p) => p.id === productId);
  const variant = variants.find((v) => v.id === variantId);
  const option = options.find((o) => o.id === optionId);
  const value = settings.find((s) => s.key === setting)?.value;
  const fee = deliveryFeeCentavos(value);
  const booking = capacity.find((c) => c.date === date);
  const categoryChoices: Choice[] = categories.map((c) => [c.id, c.name]);
  const productChoices: Choice[] = products.map((p) => [
    p.id,
    p.name + " · " + p.status,
  ]);
  const variantChoices: Choice[] = variants.map((v) => [
    v.id,
    v.sku + " · " + v.label,
  ]);
  const productName = (id: string | null) =>
    products.find((p) => p.id === id)?.name || "";
  return (
    <>
      <h2 id="catalog">Catalog</h2>
      <Editor
        title="Category"
        section="category"
        submit={category ? "Update category" : "Create category"}
      >
        <Select
          name="id"
          label="Category"
          options={categoryChoices}
          blank="New category"
          onChange={setCategory}
        />
        <div className="fields" key={categoryId}>
          <NameSlug name={category?.name} slug={category?.slug} />
          <Active value={category?.is_active} />
        </div>
      </Editor>
      <Editor
        title="Product"
        section="product"
        submit={product ? "Update product" : "Create product"}
      >
        <Select
          name="id"
          label="Product"
          options={productChoices}
          blank="New product"
          onChange={setProduct}
        />
        <div className="fields" key={productId}>
          <NameSlug name={product?.name} slug={product?.slug} />
          <Select
            name="category"
            label="Category"
            options={categoryChoices}
            value={product?.category_id}
          />
          <label>
            Description
            <textarea
              name="description"
              defaultValue={product?.description || ""}
            />
          </label>
          <label>
            Occasions (comma separated)
            <input
              name="tags"
              defaultValue={product?.occasion_tags.join(", ")}
            />
          </label>
          <Select
            name="status"
            label="Visibility"
            options={[
              ["draft", "Draft"],
              ["active", "Active"],
              ["archived", "Archived"],
            ]}
            value={product?.status}
          />
          <Select
            name="mode"
            label="Fulfillment"
            options={[
              ["ready_made", "Ready-made"],
              ["made_to_order", "Made to order"],
            ]}
            value={product?.fulfillment_mode}
          />
          <label>
            Preparation days
            <input
              name="lead"
              min={0}
              type="number"
              required
              defaultValue={product?.lead_time_days}
            />
          </label>
          <label>
            <input
              name="featured"
              type="checkbox"
              defaultChecked={product?.featured}
            />{" "}
            Featured
          </label>
        </div>
      </Editor>
      <Editor
        title="Variant"
        section="variant"
        submit={variant ? "Update variant" : "Create variant"}
      >
        <Select
          name="id"
          label="Variant"
          options={variantChoices}
          blank="New variant"
          onChange={setVariant}
        />
        <div className="fields" key={variantId}>
          <Select
            name="product"
            label="Product"
            options={productChoices}
            value={variant?.product_id}
            disabled={!!variant}
          />
          <label>
            SKU
            <input name="sku" required defaultValue={variant?.sku} />
          </label>
          <label>
            Variant label
            <input name="name" required defaultValue={variant?.label} />
          </label>
          <label>
            Color
            <input name="color" defaultValue={variant?.color || ""} />
          </label>
          <label>
            Unit price (₱)
            <input
              name="price"
              type="number"
              min={0}
              step=".01"
              required
              defaultValue={variant ? variant.price_centavos / 100 : ""}
            />
          </label>
          <Active value={variant?.is_active} />
        </div>
      </Editor>
      <Editor
        title="Bouquet option"
        section="option"
        submit={option ? "Update option" : "Create option"}
      >
        <Select
          label="Option"
          name="id"
          options={options
            .filter((o) => o.product_id)
            .map((o) => [
              o.id,
              productName(o.product_id) + " · " + o.group_key + " · " + o.label,
            ])}
          blank="New option"
          onChange={setOption}
        />
        <div className="fields" key={optionId}>
          <Select
            name="product"
            label="Product"
            options={productChoices}
            value={option?.product_id || undefined}
            disabled={!!option}
          />
          {option && (
            <input
              name="product"
              type="hidden"
              value={option.product_id || ""}
            />
          )}
          <label>
            Option group
            <input
              name="group"
              required
              defaultValue={option?.group_key}
              readOnly={!!option}
            />
          </label>
          <label>
            Option key
            <input
              name="slug"
              required
              defaultValue={option?.option_key}
              readOnly={!!option}
            />
          </label>
          <label>
            Label
            <input name="name" required defaultValue={option?.label} />
          </label>
          <label>
            Extra price per unit (₱)
            <input
              type="number"
              name="price"
              min={0}
              step=".01"
              required
              defaultValue={option ? option.price_delta_centavos / 100 : ""}
            />
          </label>
          <Active value={option?.active} />
        </div>
      </Editor>
      <Editor title="Catalog photo" section="photo" submit="Upload photo">
        <Select name="product" label="Product" options={productChoices} />
        <label>
          Photo description
          <input name="alt" required />
        </label>
        <label>
          Gallery position
          <input required type="number" name="sort" defaultValue={0} />
        </label>
        <label>
          Photo (up to 5 MB)
          <input
            type="file"
            name="photo"
            accept="image/png,image/jpeg,image/webp"
            required
          />
        </label>
      </Editor>
      {photos.length > 0 && (
        <Editor
          title="Photo removal"
          section="remove-photo"
          submit="Remove photo"
        >
          <Select
            name="id"
            label="Photo"
            options={photos.map((x) => [
              x.id,
              productName(x.product_id) + " · " + x.alt_text,
            ])}
          />
        </Editor>
      )}
      <h2 id="stock">Inventory</h2>
      <Editor
        title="Stock adjustment"
        section="stock"
        submit="Adjust inventory"
      >
        <Select name="variant" label="Variant" options={variantChoices} />
        <label>
          Units to add or subtract
          <input
            name="change"
            type="number"
            placeholder="e.g. 5 or -2"
            required
          />
        </label>
        <label>
          Reason
          <input name="reason" minLength={2} maxLength={200} required />
        </label>
      </Editor>
      {variants.map((v) => (
        <div className="line" key={v.id}>
          <strong>{v.sku}</strong>
          {v.stock_on_hand - v.reserved_qty} available · {v.reserved_qty}{" "}
          reserved
        </div>
      ))}
      <h2 id="settings">Store settings</h2>
      <Editor
        title="Delivery, payment and policies"
        section="setting"
        submit="Save setting"
      >
        <Select
          label="Setting"
          name="setting"
          options={settingOptions}
          onChange={setSetting}
        />
        {setting === "fulfillment" ? (
          <label>
            Delivery fee (₱) · Leave blank to disable delivery
            <input
              type="number"
              name="value"
              step=".01"
              min={0}
              defaultValue={fee === null ? "" : fee / 100}
            />
          </label>
        ) : (
          <label>
            Published text
            <textarea
              key={setting}
              rows={6}
              name="value"
              defaultValue={typeof value === "string" ? value : ""}
            />
          </label>
        )}
      </Editor>
      <Editor
        title="Daily production capacity"
        section="capacity"
        submit="Set daily capacity"
      >
        <label>
          Date
          <input
            type="date"
            name="date"
            required
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Maximum units
          <input
            key={date}
            name="units"
            type="number"
            required
            min={booking?.booked_units || 0}
            defaultValue={booking?.max_units}
          />
        </label>
        {booking && <small>{booking.booked_units} units already booked</small>}
      </Editor>
    </>
  );
}
