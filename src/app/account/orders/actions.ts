"use server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/store";
import { validatedImage } from "@/lib/photo";
import type { Database } from "@/lib/supabase/database.types";

function finish(id: string, success: boolean): never {
  const path = "/account/orders/" + encodeURIComponent(id);
  revalidatePath(path);
  revalidatePath("/account/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/reports");
  redirect(path + (success ? "" : "?status=retry"));
}

export async function proof(id: string, form: FormData) {
  const { client, user } = await requireUser();
  const { data } = await client
    .from("orders")
    .select("customer_id,status,payment_status")
    .eq("id", id)
    .eq("customer_id", user.id)
    .maybeSingle();
  if (
    !data ||
    data.status === "cancelled" ||
    !["failed", "unpaid"].includes(data.payment_status)
  )
    finish(id, false);
  const ref = String(form.get("reference") || "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z0-9-]{4,80}$/.test(ref)) finish(id, false);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !secret) finish(id, false);
  const storage = createClient(supabaseUrl, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from("payment-proofs");
  const path = `${user.id}/${id}/${crypto.randomUUID()}.webp`;
  let uploaded = false;
  try {
    const img = await validatedImage(form.get("proof"));
    const result = await storage.upload(path, img, {
      contentType: "image/webp",
    });
    uploaded = !result.error;
  } catch {
    uploaded = false;
  }
  if (!uploaded) finish(id, false);
  const { error } = await client.rpc("record_payment", {
    order_id_input: id,
    operation: "submit",
    reference_input: ref,
    proof: path,
  });
  if (error) await storage.remove([path]);
  finish(id, !error);
}

export async function payment(id: string, form: FormData) {
  const { client } = await requireAdmin();
  const { error } = await client.rpc("record_payment", {
    order_id_input: id,
    operation: String(form.get("operation")),
    reference_input: String(form.get("reference") || ""),
  });
  finish(id, !error);
}

export async function transition(id: string, form: FormData) {
  const { client } = await requireUser();
  const target = String(
    form.get("target"),
  ) as Database["public"]["Enums"]["order_state"];
  const { error } = await client.rpc("advance_order", {
    order_id_input: id,
    target,
  });
  finish(id, !error);
}
