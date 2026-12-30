import Image from "next/image";
import Link from "next/link";
import { catalog } from "@/lib/store";
import { ProductList } from "@/components/product-list";
import { InstagramLink } from "@/components/ui";

export default async function Builder() {
  const products = (await catalog()).filter(
    (p) =>
      p.fulfillment_mode === "made_to_order" && p.customization_options.length,
  );
  return (
    <>
      <h1>Build a bouquet</h1>
      <p>
        Choose a flower, then select its color, stem quantity and finishing
        details.
      </p>
      {products.length ? (
        <ProductList products={products} />
      ) : (
        <section className="detail">
          <div>
            <Image
              src="/images/bouquet-mixed-garden.webp"
              alt="Sample custom mixed chenille bouquet with woven abaca wrap"
              width={900}
              height={1200}
            />
          </div>
          <div>
            <h2>Custom orders opening soon</h2>
            <p>
              Configurable bouquet options will appear here once published by
              the studio. In the meantime, browse{" "}
              <Link href="/shop">the shop</Link> or message us on{" "}
              <InstagramLink />.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
