import { tint } from "@/lib/bouquet";
import Image from "next/image";
import Link from "next/link";
import { Flower2 } from "lucide-react";
import { displaySelection, isStem } from "@/lib/selection";
import type { Product } from "@/lib/store";
import { money } from "@/lib/basket";
export function ProductList({
  products,
  matchVariant = false,
  showcase = false,
}: {
  products: Product[];
  matchVariant?: boolean;
  showcase?: boolean;
}) {
  return (
    <div className="tiles">
      {products.map((p, index) => {
        const { cheapest, price, variable, available } = displaySelection(p);
        const colors = [
          ...new Set(
            p.product_variants
              .map((v) => v.color)
              .filter((color): color is string => !!color),
          ),
        ];
        const href =
          "/shop/" +
          p.slug +
          (matchVariant && cheapest ? "?variant=" + cheapest.id : "");
        const photo = p.product_images[0];
        return (
          <Link className="tile" href={href} key={p.id}>
            {photo ? (
              <Image
                loading={!showcase && index < 4 ? "eager" : "lazy"}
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
            {!showcase && <small>{p.categories.name}</small>}
            {showcase ? <h3>{p.name}</h3> : <h2>{p.name}</h2>}
            {colors.length > 1 && (
              <div className="tile-colors">
                <span className="sr-only">
                  Colors include {colors.join(", ")}
                </span>
                {colors.slice(0, 8).map((color) => (
                  <span
                    key={color}
                    title={color}
                    aria-hidden="true"
                    style={{ background: tint(color) }}
                  />
                ))}
              </div>
            )}
            {cheapest && (
              <p>
                {variable && "From "}
                {money(price)}
                {isStem(p) && " per stem"}
              </p>
            )}
            {!showcase && isStem(p) && available && (
              <small>1, 5, 10 or a custom count</small>
            )}
            {!showcase && (
              <small>
                {available
                  ? p.fulfillment_mode === "made_to_order"
                    ? "Made to order"
                    : "In stock"
                  : cheapest
                    ? "Sold out"
                    : "Unavailable"}
              </small>
            )}
          </Link>
        );
      })}
    </div>
  );
}
