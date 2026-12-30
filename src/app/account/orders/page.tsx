import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { money } from "@/lib/basket";
export default async function Orders() {
  const { client, user } = await requireUser();
  const { data, error } = await client
    .from("orders")
    .select(
      "id,order_number,status,total_centavos,payment_status,requested_date",
    )
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Orders unavailable.");
  return (
    <>
      <h1>Your orders</h1>
      {data.length ? (
        data.map((o) => (
          <div className="line" key={o.id}>
            <div>
              <Link href={"/account/orders/" + o.id}>{o.order_number}</Link>
              <small>{o.requested_date}</small>
            </div>
            <div>
              {o.status.replaceAll("_", " ")}
              <small>{o.payment_status.replaceAll("_", " ")}</small>
            </div>
            <strong>{money(o.total_centavos)}</strong>
          </div>
        ))
      ) : (
        <p>
          You have no orders yet. <Link href="/shop">Browse flowers</Link>
        </p>
      )}
    </>
  );
}
