import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import crypto from "node:crypto";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const jwtSecret = process.env.SUPABASE_JWT_SECRET;

if (!url || !anonKey || !serviceKey || !jwtSecret) {
  throw new Error("Missing SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, or SUPABASE_JWT_SECRET");
}

function signUserJwt(sub) {
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({
    aud: "authenticated",
    exp: now + 300,
    iat: now,
    sub,
    role: "authenticated",
  })}`;
  const sig = crypto.createHmac("sha256", jwtSecret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const suffix = crypto.randomUUID().slice(0, 8);
const emailA = `race-a-${suffix}@example.test`;
const emailB = `race-b-${suffix}@example.test`;
const password = `Pass-${suffix}-Test!`;

let userAId;
let userBId;
let categoryId;
let productId;
let variantId;
const createdOrderIds = [];

try {
  const uA = await admin.auth.admin.createUser({ email: emailA, password, email_confirm: true });
  assert.ifError(uA.error);
  userAId = uA.data.user.id;

  const uB = await admin.auth.admin.createUser({ email: emailB, password, email_confirm: true });
  assert.ifError(uB.error);
  userBId = uB.data.user.id;

  const cat = await admin
    .from("categories")
    .insert({ slug: `race-cat-${suffix}`, name: "Race Test", is_active: true })
    .select("id")
    .single();
  assert.ifError(cat.error);
  categoryId = cat.data.id;

  const prod = await admin
    .from("products")
    .insert({
      category_id: categoryId,
      slug: `race-prod-${suffix}`,
      name: "Last Stem Box",
      status: "active",
      fulfillment_mode: "ready_made",
      lead_time_days: 0,
    })
    .select("id")
    .single();
  assert.ifError(prod.error);
  productId = prod.data.id;

  const variant = await admin
    .from("product_variants")
    .insert({
      product_id: productId,
      sku: `RACE-${suffix}`,
      label: "Single",
      price_centavos: 45000,
      stock_on_hand: 1,
      reserved_qty: 0,
      is_active: true,
    })
    .select("id")
    .single();
  assert.ifError(variant.error);
  variantId = variant.data.id;

  const clientA = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${signUserJwt(userAId)}` } },
  });
  const clientB = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${signUserJwt(userBId)}` } },
  });

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const payloadA = {
    lines: [{ variant: variantId, quantity: 1 }],
    source: "website",
    method: "pickup",
    payment: "transfer",
    date: today,
    name: "Race Buyer A",
    phone: "+639170000001",
  };
  const payloadB = { ...payloadA, name: "Race Buyer B", phone: "+639170000002" };

  const [qA, qB] = await Promise.all([
    clientA.rpc("order_quote", { payload: payloadA }),
    clientB.rpc("order_quote", { payload: payloadB }),
  ]);
  assert.ifError(qA.error);
  assert.ifError(qB.error);

  const [rA, rB] = await Promise.all([
    clientA.rpc("place_order", {
      payload: payloadA,
      expected: qA.data,
      command_key: crypto.randomUUID(),
    }),
    clientB.rpc("place_order", {
      payload: payloadB,
      expected: qB.data,
      command_key: crypto.randomUUID(),
    }),
  ]);

  const successes = [rA, rB].filter((r) => !r.error);
  const failures = [rA, rB].filter((r) => r.error);

  assert.equal(successes.length, 1, `Expected 1 winner, got ${successes.length}`);
  assert.equal(failures.length, 1, `Expected 1 loser, got ${failures.length}`);
  assert.match(failures[0].error.message, /Insufficient available stock/);
  createdOrderIds.push(successes[0].data);

  const after = await admin
    .from("product_variants")
    .select("stock_on_hand, reserved_qty")
    .eq("id", variantId)
    .single();
  assert.ifError(after.error);
  assert.equal(after.data.stock_on_hand, 1);
  assert.equal(after.data.reserved_qty, 1);

  console.log("Concurrent last-stock race test PASSED (1 winner, 1 stock-exhaustion failure).");
} finally {
  if (createdOrderIds.length > 0) {
    await admin.from("order_status_history").delete().in("order_id", createdOrderIds);
    await admin.from("inventory_movements").delete().eq("variant_id", variantId);
    await admin.from("order_items").delete().in("order_id", createdOrderIds);
    await admin.from("orders").delete().in("id", createdOrderIds);
  }
  if (variantId) await admin.from("product_variants").delete().eq("id", variantId);
  if (productId) await admin.from("products").delete().eq("id", productId);
  if (categoryId) await admin.from("categories").delete().eq("id", categoryId);
  if (userAId) await admin.auth.admin.deleteUser(userAId);
  if (userBId) await admin.auth.admin.deleteUser(userBId);
}
