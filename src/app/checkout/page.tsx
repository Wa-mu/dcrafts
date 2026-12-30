import { Basket } from "@/components/basket";
import { requireUser } from "@/lib/supabase/server";
import { publicSettings } from "@/lib/store";
import { deliveryFeeCentavos } from "@/lib/basket";
export default async function Checkout() {
  await requireUser("/login?next=checkout");
  const settings = await publicSettings();
  const transfers =
    typeof settings.payment_instructions === "string" &&
    settings.payment_instructions.trim().length > 0;
  return (
    <Basket
      mode="checkout"
      transfers={transfers}
      fee={transfers ? deliveryFeeCentavos(settings.fulfillment) : null}
    />
  );
}
