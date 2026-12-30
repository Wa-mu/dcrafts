import Link from "next/link";
import { requireAdmin } from "@/lib/store";
import { money } from "@/lib/basket";
import { Editors } from "./editors";
import type { Database } from "@/lib/supabase/database.types";
import { Button } from "@/components/ui";

const statuses: Database["public"]["Enums"]["order_state"][] = [
  "pending",
  "confirmed",
  "in_production",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
];
export default async function Admin({ searchParams }: PageProps<"/admin">) {
  const { client } = await requireAdmin();
  const q = await searchParams;
  const status = statuses.find((s) => s === q.status);
  const number = String(q.order || "")
    .trim()
    .replace(/[^a-zA-Z0-9-]/g, "")
    .slice(0, 32);
  const page = Math.min(100000, Math.max(1, Math.floor(Number(q.page) || 1)));
  const start = (page - 1) * 15;
  let queue = client
    .from("orders")
    .select(
      "id,order_number,status,payment_status,source,requested_date,total_centavos",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + 14);
  if (status) queue = queue.eq("status", status);
  if (number) queue = queue.ilike("order_number", "%" + number + "%");
  const [
    cat,
    prod,
    variants,
    orders,
    people,
    settings,
    photos,
    options,
    capacity,
  ] = await Promise.all([
    client.from("categories").select("id,name,slug,is_active").order("name"),
    client
      .from("products")
      .select(
        "id,name,status,slug,category_id,description,lead_time_days,fulfillment_mode,featured,occasion_tags",
      )
      .order("name"),
    client
      .from("product_variants")
      .select(
        "id,sku,label,stock_on_hand,reserved_qty,color,is_active,product_id,price_centavos",
      )
      .order("sku"),
    queue,
    client
      .from("profiles")
      .select("id,display_name")
      .order("created_at", { ascending: false })
      .limit(100),
    client
      .from("store_settings")
      .select("key,value")
      .in("key", [
        "fulfillment",
        "payment_instructions",
        "privacy",
        "terms",
        "refund_policy",
      ]),
    client.from("product_images").select("id,alt_text,product_id"),
    client
      .from("customization_options")
      .select(
        "id,product_id,group_key,option_key,label,price_delta_centavos,active",
      ),
    client
      .from("production_capacity")
      .select("date,max_units,booked_units")
      .order("date", { ascending: false })
      .limit(365),
  ]);
  if (
    cat.error ||
    prod.error ||
    variants.error ||
    orders.error ||
    people.error ||
    settings.error ||
    photos.error ||
    options.error ||
    capacity.error
  )
    throw new Error("Admin data unavailable.");
  const pageLink = (n: number) =>
    "/admin?" +
    new URLSearchParams({
      order: number,
      status: status || "",
      page: String(n),
    }) +
    "#orders";
  return (
    <>
      <div className="row admin-heading">
        <h1>Studio overview</h1>
        <div className="actions">
          <Link className="button" href="/admin/pos">
            Open counter sale
          </Link>
          <Link className="button secondary" href="/admin/reports">
            Finance and reports
          </Link>
        </div>
      </div>
      <div className="admin-shell">
        <aside aria-label="Studio tools">
          <a href="#orders">Orders</a>
          <a href="#catalog">Catalog</a>
          <a href="#stock">Inventory</a>
          <a href="#settings">Settings</a>
          <a href="#customers">Customers</a>
        </aside>
        <div>
          <section id="orders">
            <h2>Orders and production</h2>
            <form className="filters" action="/admin">
              <label>
                Order number
                <input
                  type="search"
                  name="order"
                  maxLength={32}
                  defaultValue={number}
                />
              </label>
              <label>
                Status
                <select name="status" defaultValue={status}>
                  <option value="">All</option>
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <Button>Find orders</Button>
              {(status || number) && <Link href="/admin">Reset</Link>}
            </form>
            {orders.data.map((o) => (
              <div className="line" key={o.id}>
                <div>
                  <Link href={"/account/orders/" + o.id}>{o.order_number}</Link>
                  <small>
                    {o.requested_date} · {o.source}
                  </small>
                </div>
                <div>
                  {o.status.replaceAll("_", " ")}
                  <small>{o.payment_status.replaceAll("_", " ")}</small>
                </div>
                <strong>{money(o.total_centavos)}</strong>
              </div>
            ))}
            {!orders.data.length && (
              <p>
                {number || status
                  ? "No matching orders. Try a different number or status."
                  : "No orders yet."}
              </p>
            )}
            <div className="actions">
              {page > 1 && (
                <Link className="button secondary" href={pageLink(page - 1)}>
                  Previous
                </Link>
              )}
              {(orders.count ?? 0) > start + 15 && (
                <Link className="button secondary" href={pageLink(page + 1)}>
                  Next orders
                </Link>
              )}
            </div>
          </section>
          <Editors
            categories={cat.data}
            products={prod.data}
            variants={variants.data}
            settings={settings.data}
            photos={photos.data}
            options={options.data}
            capacity={capacity.data}
          />
          <details id="customers">
            <summary>Recent customers</summary>
            {people.data.map((x) => (
              <p key={x.id}>{x.display_name || "Unnamed account"}</p>
            ))}
          </details>
        </div>
      </div>
    </>
  );
}
