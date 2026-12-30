import Image from "next/image";
import Link from "next/link";
import { displaySelection, optionCost } from "@/lib/selection";
import { catalog } from "@/lib/store";
import { ProductList } from "@/components/product-list";
import { ShopFilters } from "./shop-filters";

export default async function Shop({ searchParams }: PageProps<"/shop">) {
  const all = await catalog();
  const params = await searchParams;
  const get = (k: string) =>
    typeof params[k] === "string" ? params[k].trim() : "";
  const max = get("max");
  const filters = {
    q: get("q"),
    category: get("category"),
    color: get("color"),
    occasion: get("occasion"),
    max: max && Number.isFinite(Number(max)) && Number(max) >= 0 ? max : "",
    sort: get("sort") === "price" ? "price" : "",
  };
  const query = filters.q.toLowerCase();
  const options = {
    category: all.map((p) => p.categories.name),
    color: all.flatMap((p) => p.product_variants.map((v) => v.color || "")),
    occasion: all.flatMap((p) => p.occasion_tags),
  };
  const products = all
    .filter(
      (p) =>
        [p.name, p.description, p.categories.name]
          .join(" ")
          .toLowerCase()
          .includes(query) &&
        (!filters.category || p.categories.name === filters.category) &&
        (!filters.occasion || p.occasion_tags.includes(filters.occasion)),
    )
    .map((p) => {
      const options = optionCost(p.customization_options);
      return {
        ...p,
        product_variants: p.product_variants.filter(
          (v) =>
            (!filters.color || v.color === filters.color) &&
            (!filters.max ||
              v.price_centavos + options <=
                Math.round(Number(filters.max) * 100)),
        ),
      };
    })
    .filter(
      (p) => p.product_variants.length || (!filters.max && !filters.color),
    );
  if (filters.sort === "price") {
    const prices = new Map(
      products.map((p) => [p.id, displaySelection(p).price]),
    );
    products.sort((a, b) => prices.get(a.id)! - prices.get(b.id)!);
  }
  return (
    <>
      <h1>The flower shop</h1>
      <ShopFilters
        key={JSON.stringify(filters)}
        filters={filters}
        options={options}
        count={products.length}
      />
      {products.length ? (
        <ProductList
          products={products}
          matchVariant={!!filters.color || !!filters.max}
        />
      ) : all.length ? (
        <section className="empty">
          <h2>No flowers match this selection</h2>
          <p>
            Try a different color, a higher price limit or a shorter search.
          </p>
          <Link href="/shop" className="button secondary">
            Browse all flowers
          </Link>
        </section>
      ) : (
        <section className="empty shop-preview">
          <Image
            src="/images/bouquet-mixed-garden-wide.webp"
            alt="A mixed bouquet wrapped in woven mesh from the studio"
            loading="eager"
            sizes="(max-width: 750px) 90vw, (max-width: 1200px) 38vw, 450px"
            width={640}
            height={420}
          />
          <div>
            <h2>Our next collection is in the works</h2>
            <p>
              Flowers will appear here when they’re ready to order. In the
              meantime, explore recent work or contact the studio.
            </p>
            <div className="actions">
              <Link href="/#creations" className="button">
                Recent creations
              </Link>
              <Link href="/contact" className="button secondary">
                Contact us
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
