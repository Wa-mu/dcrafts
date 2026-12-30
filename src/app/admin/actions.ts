"use server";
import { requireAdmin } from "@/lib/store";
import { validatedImage } from "@/lib/photo";
import { revalidatePath } from "next/cache";

function nonNegativeCentavos(raw: string): number | null {
  if (raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export async function manage(form: FormData) {
  const { client } = await requireAdmin();
  const field = (k: string) => String(form.get(k) || "").trim();
  const id = field("id");
  const section = field("section");
  let ok = false;
  try {
    switch (section) {
      case "category": {
        const row = {
          name: field("name"),
          slug: field("slug"),
          is_active: form.has("active"),
        };
        if (!row.name || !/^[a-z0-9-]+$/.test(row.slug)) break;
        const r = id
          ? await client
              .from("categories")
              .update(row)
              .eq("id", id)
              .select("id")
              .single()
          : await client.from("categories").insert(row);
        ok = !r.error;
        break;
      }
      case "product": {
        const lead = Number(field("lead"));
        const status = field("status");
        const mode = field("mode");
        if (
          !field("name") ||
          !/^[a-z0-9-]+$/.test(field("slug")) ||
          !Number.isInteger(lead) ||
          lead < 0 ||
          !["draft", "active", "archived"].includes(status) ||
          !["ready_made", "made_to_order"].includes(mode)
        )
          break;
        const row = {
          name: field("name"),
          slug: field("slug"),
          category_id: field("category"),
          description: field("description"),
          status,
          fulfillment_mode: mode,
          lead_time_days: lead,
          featured: form.has("featured"),
          occasion_tags: field("tags")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        };
        const r = id
          ? await client
              .from("products")
              .update(row)
              .eq("id", id)
              .select("id")
              .single()
          : await client.from("products").insert(row);
        ok = !r.error;
        break;
      }
      case "variant": {
        const price = nonNegativeCentavos(field("price"));
        if (!field("sku") || !field("name") || price === null) break;
        const row = {
          sku: field("sku"),
          label: field("name"),
          color: field("color"),
          price_centavos: price,
          is_active: form.has("active"),
        };
        const r = id
          ? await client
              .from("product_variants")
              .update(row)
              .eq("id", id)
              .select("id")
              .single()
          : await client
              .from("product_variants")
              .insert({ ...row, product_id: field("product") });
        ok = !r.error;
        break;
      }
      case "option": {
        const price = nonNegativeCentavos(field("price"));
        if (
          !field("product") ||
          !field("group") ||
          !field("slug") ||
          !field("name") ||
          price === null
        )
          break;
        const row = {
          product_id: field("product"),
          group_key: field("group"),
          option_key: field("slug"),
          label: field("name"),
          price_delta_centavos: price,
          active: form.has("active"),
        };
        ok = !(
          await client
            .from("customization_options")
            .upsert(row, { onConflict: "product_id,group_key,option_key" })
        ).error;
        break;
      }
      case "stock": {
        const change = Number(field("change"));
        if (!Number.isInteger(change) || change === 0) break;
        ok = !(
          await client.rpc("adjust_inventory", {
            variant: field("variant"),
            change,
            reason_input: field("reason"),
            command_key: field("key"),
          })
        ).error;
        break;
      }
      case "photo": {
        const sort = Number(field("sort") || "0");
        if (!field("product") || !field("alt") || !Number.isInteger(sort))
          break;
        const bytes = await validatedImage(form.get("photo"));
        const path = `${field("product")}/${crypto.randomUUID()}.webp`;
        const storage = client.storage.from("product-photos");
        const uploaded = await storage.upload(path, bytes, {
          contentType: "image/webp",
        });
        if (!uploaded.error) {
          const inserted = await client.from("product_images").insert({
            product_id: field("product"),
            object_path: path,
            alt_text: field("alt"),
            sort_order: sort,
          });
          if (inserted.error) {
            await storage.remove([path]);
          } else {
            ok = true;
          }
        }
        break;
      }
      case "remove-photo": {
        if (!id) break;
        const existing = await client
          .from("product_images")
          .select("object_path")
          .eq("id", id)
          .maybeSingle();
        if (existing.error || !existing.data) break;
        const deleted = await client
          .from("product_images")
          .delete()
          .eq("id", id);
        if (!deleted.error) {
          await client.storage
            .from("product-photos")
            .remove([existing.data.object_path]);
          ok = true;
        }
        break;
      }
      case "setting": {
        const key = field("setting");
        if (
          ![
            "payment_instructions",
            "privacy",
            "terms",
            "refund_policy",
            "fulfillment",
          ].includes(key)
        )
          break;
        let value: string | { delivery_centavos: number | null };
        if (key === "fulfillment") {
          const raw = field("value");
          const centavos = raw === "" ? null : nonNegativeCentavos(raw);
          if (raw !== "" && centavos === null) break;
          value = { delivery_centavos: centavos };
        } else {
          value = field("value");
        }
        ok = !(await client.from("store_settings").upsert({ key, value }))
          .error;
        break;
      }
      case "capacity": {
        const date = field("date");
        const max_units = Number(field("units"));
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isInteger(max_units) ||
          max_units < 0
        )
          break;
        const { data } = await client
          .from("production_capacity")
          .select("date")
          .eq("date", date)
          .maybeSingle();
        const r = data
          ? await client
              .from("production_capacity")
              .update({ max_units })
              .eq("date", date)
          : await client
              .from("production_capacity")
              .insert({ date, max_units });
        ok = !r.error;
        break;
      }
    }
  } catch {
    ok = false;
  }
  if (!ok) return { ok: false };
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/pos");
  revalidatePath("/checkout");
  revalidatePath("/custom-bouquet");
  revalidatePath("/shop", "layout");
  revalidatePath("/[info]", "page");
  return { ok: true };
}
