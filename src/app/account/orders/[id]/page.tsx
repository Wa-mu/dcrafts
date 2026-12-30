import { requireUser } from "@/lib/supabase/server";
import { publicSettings } from "@/lib/store";
import { notFound } from "next/navigation";
import { money } from "@/lib/basket";
import { PrintButton } from "@/components/print-button";
import Link from "next/link";
import { OrderControls } from "@/components/order-controls";
import { SubmitButton } from "@/components/submit-button";
import { proof } from "../actions";

export default async function Detail({
  params,
  searchParams,
}: PageProps<"/account/orders/[id]">) {
  const { id } = await params;
  const { client, user } = await requireUser();
  const { data: o, error } = await client
    .from("orders")
    .select(
      "*,order_items(id,product_name_snapshot,quantity,customization_snapshot,line_total_centavos),payments(*),order_status_history(*)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error || !o) notFound();
  const m = await client
    .from("admin_memberships")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  const staff = !!m.data;
  const instructions = (await publicSettings()).payment_instructions;
  const contact = o.contact_snapshot as {
    name?: string;
    phone?: string;
    cash_received?: number;
    payment?: string;
  };
  const address = o.address_snapshot as { address?: string } | null;
  const history = [...o.order_status_history].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  const paymentEntries = await Promise.all(
    o.payments.map(async (p) => {
      const signed = p.proof_object_path
        ? (
            await client.storage
              .from("payment-proofs")
              .createSignedUrl(p.proof_object_path, 120)
          ).data
        : null;
      return { ...p, signedUrl: signed?.signedUrl || null };
    }),
  );

  return (
    <section className="receipt">
      <div className="actions print-hidden">
        {staff ? (
          <>
            <Link href="/admin">Studio overview</Link>
            <Link href="/admin/pos">New counter sale</Link>
          </>
        ) : (
          <Link href="/account/orders">Order history</Link>
        )}
      </div>
      <p className="eyebrow">Order summary · {o.source}</p>
      <h1>{o.order_number}</h1>
      <p>
        <strong>{o.status.replaceAll("_", " ")}</strong> · Payment{" "}
        {o.payment_status.replaceAll("_", " ")}
      </p>
      <p>
        {o.fulfillment_method === "pickup" ? "Pickup" : "Delivery"} ·{" "}
        {o.confirmed_date ? "Confirmed" : "Requested"} for{" "}
        {o.confirmed_date || o.requested_date}
      </p>
      <p>
        {contact.name} {contact.phone} {address?.address}
      </p>
      <PrintButton />
      {(await searchParams).status && (
        <p role="alert">
          The action could not be completed. Check the current status and
          details.
        </p>
      )}
      {o.order_items.map((i) => (
        <div className="line" key={i.id}>
          <div>
            {i.product_name_snapshot} × {i.quantity}
            {(i.customization_snapshot as { main_flower?: boolean })
              ?.main_flower && <strong className="block">Main flower</strong>}
            <small>
              {Object.values(
                (
                  i.customization_snapshot as {
                    options?: Record<string, string>;
                  }
                )?.options || {},
              ).join(" · ")}{" "}
              {(i.customization_snapshot as { message?: string })?.message}
            </small>
          </div>
          {money(i.line_total_centavos)}
        </div>
      ))}
      <p>
        Subtotal {money(o.subtotal_centavos)} · Delivery{" "}
        {money(o.delivery_fee_centavos)} · Discount {money(o.discount_centavos)}
      </p>
      <h2>Total {money(o.total_centavos)}</h2>
      {contact.cash_received != null && (
        <p>
          Cash {money(contact.cash_received)} · Change{" "}
          {money(contact.cash_received - o.total_centavos)}
        </p>
      )}
      <h2>Tracking</h2>
      {history.map((h) => (
        <p key={h.id}>
          {new Date(h.created_at).toLocaleString("en-PH", {
            timeZone: "Asia/Manila",
          })}{" "}
          · {h.to_status.replaceAll("_", " ")}
        </p>
      ))}
      {paymentEntries.map((p) => (
        <p key={p.id}>
          {p.kind} · {p.method} · {p.status} · {money(p.amount_centavos)}{" "}
          {p.normalized_reference} {p.rejection_reason}{" "}
          {p.signedUrl && (
            <a href={p.signedUrl} target="_blank" rel="noopener noreferrer">
              View proof
            </a>
          )}
        </p>
      ))}
      {o.customer_id === user.id &&
        o.status !== "cancelled" &&
        ["failed", "unpaid"].includes(o.payment_status) &&
        typeof instructions === "string" &&
        instructions.trim() !== "" && (
          <form className="stack" action={proof.bind(null, id)}>
            <h2>Submit transfer proof</h2>
            <p>{instructions}</p>
            <label>
              Reference
              <input name="reference" required pattern="[A-Za-z0-9\-]{4,80}" />
            </label>
            <label>
              Proof image (up to 5 MB)
              <input
                name="proof"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                required
              />
            </label>
            <SubmitButton pendingLabel="Uploading…">
              Submit for verification
            </SubmitButton>
          </form>
        )}
      <OrderControls
        staff={staff}
        cash={contact.payment === "cash"}
        order={{
          id: o.id,
          order_number: o.order_number,
          total_centavos: o.total_centavos,
          status: o.status,
          payment_status: o.payment_status,
          fulfillment_method: o.fulfillment_method,
        }}
      />
    </section>
  );
}
