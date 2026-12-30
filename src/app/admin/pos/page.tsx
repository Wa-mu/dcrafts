import { requireAdmin, catalog, publicSettings } from "@/lib/store";
import { Basket } from "@/components/basket";
import { deliveryFeeCentavos } from "@/lib/basket";
export default async function POS() {
  await requireAdmin();
  const [products, settings] = await Promise.all([catalog(), publicSettings()]);
  return (
    <Basket
      mode="staff"
      transfers
      fee={deliveryFeeCentavos(settings.fulfillment)}
      variants={products.flatMap((p) =>
        p.product_variants.map((v) => ({
          id: v.id,
          label: p.name + " / " + v.label,
          sku: v.sku,
          price: v.price_centavos,
          lead: p.lead_time_days,
          available:
            p.fulfillment_mode === "made_to_order"
              ? null
              : v.stock_on_hand - v.reserved_qty,
          options: p.customization_options,
        })),
      )}
    />
  );
}
