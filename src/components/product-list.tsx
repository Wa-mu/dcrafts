import Image from "next/image";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import { displaySelection, isStem } from "@/lib/selection";
import type { Product } from "@/lib/store";
import { money } from "@/lib/basket";
export function ProductList({
  products,
  matchVariant = false,
}: {
  products: Product[];
  matchVariant?: boolean;
}) {
  return (
    <div className="tiles">
      {products.map((p, index) => {
        const { cheapest, price, variable, available } = displaySelection(p);
        const href =
          "/shop/" +
          p.slug +
          (matchVariant && cheapest ? "?variant=" + cheapest.id : "");
        const photo = p.product_images[0];
        return (
          <Link className="tile" href={href} key={p.id}>
            {photo ? (
              <Image
                loading={index < 4 ? "eager" : "lazy"}
                unoptimized
                width={480}
                height={600}
                src={photo.url}
                alt={photo.alt_text}
              />
            ) : (
              <div className="swatch" aria-label="Product photo pending">
                <Flower2 size={54} />
              </div>
            )}
            <small>{p.categories.name}</small>
            <h2>{p.name}</h2>
            {cheapest && (
              <p>
                {variable && "From "}
                {money(price)}
                {isStem(p) && " per stem"}
              </p>
            )}
            {isStem(p) && available && (
              <small>1, 5 or 10 stems · Mix your own</small>
            )}
            <small>
              {available
                ? p.fulfillment_mode === "made_to_order"
                  ? "Made to order"
                  : "In stock"
                : cheapest
                  ? "Sold out"
                  : "Unavailable"}
            </small>
          </Link>
        );
      })}
    </div>
  );
}
