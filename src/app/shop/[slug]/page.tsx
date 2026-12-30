import { finishingVariant, isStem } from "@/lib/selection";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, database } from "@/lib/store";
import { Configure } from "@/components/configure";
import { SubmitButton } from "@/components/submit-button";
import { favorite } from "../actions";
export default async function Detail({
  params,
  searchParams,
}: PageProps<"/shop/[slug]">) {
  const [p] = await catalog((await params).slug);
  if (!p || p.slug === "bouquet-finishing") notFound();
  const variant = (await searchParams).variant;
  const [db, [finish]] = await Promise.all([
    database(),
    isStem(p) ? catalog("bouquet-finishing") : [],
  ]);
  const {
    data: { user },
  } = await db.auth.getUser();
  const saved = user
    ? (
        await db
          .from("favorites")
          .select("product_id")
          .eq("user_id", user.id)
          .eq("product_id", p.id)
          .maybeSingle()
      ).data
    : null;
  return (
    <>
      <Link href="/shop">All flowers</Link>
      <section className="detail">
        <div className="product-gallery">
          {p.product_images.length ? (
            p.product_images.map((img, i) => (
              <Image
                key={img.object_path}
                loading={i === 0 ? "eager" : "lazy"}
                unoptimized
                src={img.url}
                width={640}
                height={640}
                alt={img.alt_text}
              />
            ))
          ) : (
            <div className="swatch">Product photo pending</div>
          )}
        </div>
        <div>
          <small>{p.categories.name}</small>
          <h1>{p.name}</h1>
          <p>{p.description}</p>
          <Configure
            product={p}
            canMix={!!finishingVariant(finish)}
            initialVariant={typeof variant === "string" ? variant : undefined}
            key={p.id + variant}
          />
          <form action={favorite.bind(null, p.id, !!saved)}>
            <SubmitButton tone="secondary">
              {saved ? "Remove from favorites" : "Save to favorites"}
            </SubmitButton>
          </form>
        </div>
      </section>
    </>
  );
}
