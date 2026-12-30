import Image from "next/image";
import Link from "next/link";
import { ActionLink } from "@/components/ui";
import { catalog } from "@/lib/store";
import { ProductList } from "@/components/product-list";

const showcase = [
  {
    src: "/images/bouquet-lavender-lilies.webp",
    alt: "Handmade purple and lavender chenille lily bouquet wrapped in lilac and cream paper with sheer ribbon",
    title: "Lavender & violet lilies",
  },
  {
    src: "/images/bouquet-mixed-garden.webp",
    alt: "Close-up of a colorful handmade chenille bouquet with blue, magenta, red, and daisy blooms in woven mesh",
    title: "Mixed garden blooms",
  },
  {
    src: "/images/bouquet-mixed-garden-wide.webp",
    alt: "Woven abaca-wrapped mixed chenille flower bouquet tied with white satin ribbon",
    title: "Woven mesh wrap",
  },
];

export default async function Home() {
  const products = await catalog();
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">The flower studio</p>
          <h1>
            Flowers that
            <br />
            <em>never fade.</em>
          </h1>
          <p>Handmade chenille flowers and bouquets.</p>
          <div className="actions">
            <ActionLink href="/shop">Explore the shop</ActionLink>
            <Link className="button secondary" href="/custom-bouquet">
              Custom bouquets
            </Link>
          </div>
        </div>
        <figure className="print">
          <Image
            src="/images/bouquet-lavender-lilies.webp"
            alt="Handmade purple and lavender chenille lily bouquet wrapped in lilac paper with sheer ribbon"
            width={900}
            height={1200}
            loading="eager"
          />
          <figcaption className="sr-only">
            Handmade chenille lily bouquet by D’Crafts
          </figcaption>
        </figure>
      </section>
      {products.length > 0 ? (
        <section>
          <h2>From the studio</h2>
          <ProductList products={products.slice(0, 4)} />
        </section>
      ) : (
        <section id="creations" className="studio-gallery">
          <h2>Recent creations</h2>
          <p>
            Sample work from the studio. Pricing and online ordering go live as
            each collection is published.
          </p>
          <div className="tiles">
            {showcase.map((item) => (
              <figure className="tile gallery-card" key={item.src}>
                <Image
                  src={item.src}
                  alt={item.alt}
                  width={900}
                  height={1200}
                />
                <figcaption>{item.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
