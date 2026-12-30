import Link from "next/link";
import { catalog } from "@/lib/store";
import { InstagramLink } from "@/components/ui";
import { BouquetBuilder } from "./builder";
import "./builder.css";

export default async function Builder({
  searchParams,
}: PageProps<"/custom-bouquet">) {
  const [products, [finish], params] = await Promise.all([
    catalog(),
    catalog("bouquet-finishing"),
    searchParams,
  ]);
  const stems = products
    .filter(
      (p) =>
        ["single-stems", "demo-stems"].includes(p.categories.slug) &&
        p.fulfillment_mode === "ready_made" &&
        !p.customization_options.length,
    )
    .flatMap((p) =>
      p.product_variants.map((v) => ({
        id: v.id,
        name: p.name + (p.product_variants.length > 1 ? " · " + v.label : ""),
        color: v.color,
        price: v.price_centavos,
        available: v.stock_on_hand - v.reserved_qty,
        lead: p.lead_time_days,
        image: p.product_images[0]?.url,
      })),
    );
  const service = finish?.product_variants[0];
  const edit =
    typeof params.edit === "string" && /^\d+$/.test(params.edit)
      ? Number(params.edit)
      : undefined;
  const initial = typeof params.stem === "string" ? params.stem : "";
  return (
    <>
      <h1>Build a bouquet</h1>
      {stems.length &&
      service &&
      finish.fulfillment_mode === "made_to_order" ? (
        <BouquetBuilder
          key={initial + "-" + edit}
          stems={stems}
          initial={initial}
          edit={edit}
          finish={{
            id: service.id,
            price: service.price_centavos,
            lead: finish.lead_time_days,
            options: finish.customization_options.sort(
              (a, b) => a.price_delta_centavos - b.price_delta_centavos,
            ),
          }}
        />
      ) : (
        <p>
          Single stems are currently unavailable.{" "}
          <Link href="/shop">Browse the shop</Link> or message us on{" "}
          <InstagramLink />.
        </p>
      )}
    </>
  );
}
