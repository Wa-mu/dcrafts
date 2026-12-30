"use server";
import { requireUser } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import type { Quote } from "@/lib/basket";
function message(error: { code: string; message: string }) {
  if (error.code === "P0002")
    return "An item or option is no longer available. Check your cart and select a replacement.";
  if (error.code === "P0001") return error.message;
  if (error.code === "23514" && error.message.includes("production_capacity"))
    return "The studio is fully booked for that date. Choose a later date or reduce the quantity.";
  if (error.code === "23505")
    return "This reference has already been recorded.";
  return "This order could not be processed. Check availability and try again.";
}
export async function review(
  payload: Json,
): Promise<{ quote?: Quote; error?: string }> {
  const { client } = await requireUser();
  const r = await client.rpc("order_quote", { payload });
  return r.error
    ? { error: message(r.error) }
    : { quote: r.data as unknown as Quote };
}
export async function submit(payload: Json, quote: Quote, key: string) {
  const { client } = await requireUser();
  const r = await client.rpc("place_order", {
    payload,
    expected: quote,
    command_key: key,
  });
  return r.error ? { error: message(r.error) } : { id: r.data };
}
