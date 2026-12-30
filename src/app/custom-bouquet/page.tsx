import { isStem, finishingVariant } from "@/lib/selection";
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
  const stems = products.filter(isStem).flatMap((p) =>
    p.product_variants
      .toSorted((a, b) => a.sku.localeCompare(b.sku))
      .map((v) => ({
        id: v.id,
        product: p.id,
        name: p.name,
        label: v.label,
        color: v.color,
        price: v.price_centavos,
        available: v.stock_on_hand - v.reserved_qty,
        lead: p.lead_time_days,
        image: p.product_images[0]?.url,
      })),
  );
  const service = finishingVariant(finish);
  const edit =
    typeof params.edit === "string" && /^\d+$/.test(params.edit)
      ? Number(params.edit)
      : undefined;
  const count =
    typeof params.count === "string" && /^[1-9]\d?$/.test(params.count)
      ? Number(params.count)
      : 1;
  const initial = typeof params.stem === "string" ? params.stem : "";
  return (
    <>
      <h1>Build a bouquet</h1>
      {stems.length > 0 && service ? (
        <BouquetBuilder
          count={count}
          key={initial + "-" + count + "-" + edit}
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
          Custom bouquets are currently unavailable.{" "}
          <Link href="/shop">Browse the shop</Link> or message us on{" "}
          <InstagramLink />.
        </p>
      )}
    </>
  );
}
