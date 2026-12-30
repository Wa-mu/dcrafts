import { connection } from "next/server";
import { money } from "@/lib/basket";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Flower2,
  Plus,
  Scissors,
  Gift,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";
import { ActionLink, InstagramLink } from "@/components/ui";
import { catalog } from "@/lib/store";
import { displaySelection, finishingVariant, isStem } from "@/lib/selection";
import { ProductList } from "@/components/product-list";
import { StartBouquet } from "./start-bouquet";
import "./landing.css";

const questions = [
  [
    "Can I order just one flower?",
    "Yes. Choose a single stem in the shop, pick a shade and set the quantity to one. The same page lets you order several stems of that color.",
  ],
  [
    "How do I mix different colors?",
    "In Build a bouquet, choose a flower and shade, then add a stem. Switch shades and add another. Under Your bouquet, pick the main flower, wrap and ribbon to see your illustration.",
  ],
  [
    "Will my bouquet look exactly like the preview?",
    "The illustration shows your color choices and which flower goes in the center. Each petal is shaped by hand, so the finished arrangement will vary a little.",
  ],
  [
    "Can I include a gift message?",
    "Add your note in the gift message field before adding the flowers to your cart. You can check it again in your order summary.",
  ],
  [
    "When can I get my order?",
    "Check the preparation time on the product page. Sign in and select a date at checkout to review availability before you confirm.",
  ],
];

function Botanical() {
  return (
    <svg
      className="botanical"
      viewBox="0 0 128 170"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d="M13 163Q79 120 70 57M59 114Q77 92 101 91M42 135Q46 103 25 77M46 131Q77 112 98 118M61 107Q82 85 107 65" />
      <path d="M42 130Q9 120 23 73Q53 93 42 130M49 130Q67 102 108 119Q74 141 49 130M75 90Q75 61 116 59Q105 84 75 90M64 100Q37 85 46 60Q67 75 64 100Z" />
      <g transform="translate(68 37) rotate(13)">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 45 + ")"}
            d="M-3 -6C-17 -29 5 -40 8 -24Q9 -16 3 -6"
          />
        ))}
        <circle r="7" />
        <circle r="3" />
      </g>
    </svg>
  );
}

export default async function Home() {
  await connection();
  const [stock, assembly] = await Promise.allSettled([
    catalog(),
    catalog("bouquet-finishing"),
  ]);
  const products = stock.status === "fulfilled" ? stock.value : [];
  const finish =
    assembly.status === "fulfilled" ? assembly.value[0] : undefined;
  const available = products.filter((p) => displaySelection(p).available);
  const stems = available.filter(isStem);
  const featured = (stems.length >= 4 ? stems : available).slice(0, 4);
  const highlights = available
    .filter((p) => p.featured && !featured.includes(p))
    .slice(0, 3);
  const pool = stems
    .filter((p) => !featured.includes(p))
    .concat(stems.filter((p) => featured.includes(p)));
  const starters = finishingVariant(finish)
    ? pool
        .flatMap((p) => {
          const v = p.product_variants
            .filter((v) => v.stock_on_hand > v.reserved_qty)
            .sort((a, b) => a.sku.localeCompare(b.sku))[0];
          const photo = p.product_images[0];
          return v && photo
            ? [
                {
                  id: v.id,
                  name: p.name,
                  color: v.color || v.label,
                  price: v.price_centavos,
                  image: photo.url,
                  alt: photo.alt_text,
                },
              ]
            : [];
        })
        .slice(0, 4)
    : [];
  const canBuild = !!finishingVariant(finish) && stems.length > 0;
  const occasions = [...new Set(available.flatMap((p) => p.occasion_tags))]
    .filter(Boolean)
    .slice(0, 6);
  const links: [string, string, LucideIcon][] = [];
  if (featured.length) links.push(["collection", "Collection", Flower2]);
  if (starters.length) links.push(["design", "Pick a stem", Scissors]);
  links.push(
    ["creations", "Our studio", Gift],
    ["questions", "FAQs", MessageCircle],
  );
  return (
    <div className="landing">
      <section className="hero" aria-labelledby="welcome">
        <div className="welcome-copy">
          <p className="eyebrow">Handmade in the Philippines</p>
          <h1 id="welcome">
            Flowers that
            <br />
            <em>never fade.</em>
          </h1>
          <p className="lead">
            Brighten your desk with a single chenille stem or give someone a
            handmade bouquet in their favorite colors.
          </p>
          <div className="actions">
            <ActionLink href="/shop">Shop flowers</ActionLink>
            <Link
              className="button secondary"
              href={canBuild ? "/custom-bouquet" : "/#creations"}
            >
              {canBuild ? "Build a bouquet" : "See our work"}
            </Link>
          </div>
        </div>
        <div className="portraits">
          <div className="print">
            <Image
              src="/images/bouquet-lavender-lilies.webp"
              alt="Handmade violet lilies edged in white, wrapped in lilac paper"
              width={900}
              height={1200}
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 750px) 82vw, (max-width: 1336px) 39vw, 520px"
            />
          </div>
          <div className="snapshot">
            <Image
              src="/images/bouquet-crimson-tulip.webp"
              alt="Crimson tulips and pink lilies with a satin bow"
              width={674}
              height={794}
              loading="eager"
              sizes="(max-width: 750px) 31vw, 200px"
            />
          </div>
          <Botanical />
        </div>
      </section>
      <nav className="page-guide" aria-label="Explore this page">
        {links.map(([id, name, Icon]) => (
          <a key={id} href={"#" + id}>
            <Icon size={19} aria-hidden />
            {name}
            <ArrowDown size={15} aria-hidden />
          </a>
        ))}
      </nav>
      {stock.status === "rejected" && (
        <p role="status" className="notice">
          The flower catalog is temporarily unavailable.{" "}
          <Link href="/contact">Ask the studio about availability.</Link>
        </p>
      )}
      {featured.length > 0 && (
        <section
          className="home-block"
          id="collection"
          aria-labelledby="collection-title"
        >
          <div className="home-heading">
            <div>
              <p className="eyebrow">The collection</p>
              <h2 id="collection-title">
                {featured.every(isStem)
                  ? "Single stems"
                  : "Fresh from the studio"}
              </h2>
            </div>
            <Link href="/shop">
              View all flowers <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
          <ProductList products={featured} showcase />
          {highlights.length > 0 && (
            <div className="shop-highlights">
              <p className="eyebrow">Studio picks</p>
              {highlights.map((p) => {
                const photo = p.product_images[0],
                  offer = displaySelection(p);
                return (
                  <Link className="tile" key={p.id} href={"/shop/" + p.slug}>
                    {photo && (
                      <Image
                        src={photo.url}
                        alt=""
                        width={64}
                        height={64}
                        unoptimized
                      />
                    )}
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {offer.variable && "From "}
                        {money(offer.price)}
                      </small>
                    </span>
                    <ArrowRight size={16} aria-hidden />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}
      {starters.length > 0 && <StartBouquet flowers={starters} />}
      <section
        id="creations"
        className="home-block studio-story"
        aria-labelledby="studio-title"
      >
        <div className="studio-photos">
          <Image
            width={900}
            height={1200}
            sizes="(max-width: 750px) 73vw, 460px"
            src="/images/bouquet-mixed-garden-wide.webp"
            alt="A hand-tied arrangement of colorful blooms in woven mesh with a white bow"
          />
          <Image
            width={900}
            height={1200}
            sizes="(max-width: 750px) 45vw, 255px"
            src="/images/bouquet-mixed-garden.webp"
            alt="Close-up of chenille petals and small white daisies in the mixed bouquet"
          />
        </div>
        <div>
          <p className="eyebrow">Inside D’Crafts</p>
          <h2 id="studio-title">
            Petal by petal,
            <br />
            <em>by hand.</em>
          </h2>
          <p>
            Look closely at a lily and you’ll see the loops of soft chenille
            that give each petal its shape. We bend and twist the wire by hand,
            then gather the stems and tie the finished bouquet with ribbon.
          </p>
          <p>
            Have a color combination in mind? Send the studio your inspiration
            and the date you need it.
          </p>
          <InstagramLink className="button secondary" />
        </div>
      </section>
      {occasions.length > 0 && (
        <section className="gifting" aria-labelledby="occasions">
          <Gift size={30} aria-hidden />
          <h2 id="occasions">What’s the occasion?</h2>
          <div>
            {occasions.map((occasion) => (
              <Link
                className="button secondary"
                key={occasion}
                href={"/shop?occasion=" + encodeURIComponent(occasion)}
              >
                {occasion}
                <ArrowRight aria-hidden size={16} />
              </Link>
            ))}
          </div>
        </section>
      )}
      <section
        className="home-block home-faq"
        id="questions"
        aria-labelledby="faq-title"
      >
        <div>
          <p className="eyebrow">Before you order</p>
          <h2 id="faq-title">Flower FAQs</h2>
          <Link href="/contact">
            Ask the studio <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} aria-hidden />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="home-outro" aria-labelledby="outro-title">
        <Botanical />
        <h2 id="outro-title">Find their favorite flower.</h2>
        <div className="actions">
          <ActionLink href="/shop">Explore the shop</ActionLink>
          {canBuild && (
            <Link className="button secondary" href="/custom-bouquet">
              Build a bouquet
            </Link>
          )}
        </div>
      </section>
      <a className="return-top" href="#top">
        Back to top <ArrowUp size={15} aria-hidden />
      </a>
    </div>
  );
}
