"use client";

import { useState } from "react";
import Image from "next/image";
import { ActionLink } from "@/components/ui";
import { money } from "@/lib/basket";
import { tint } from "@/lib/bouquet";

type Flower = {
  id: string;
  name: string;
  color: string;
  price: number;
  image: string;
  alt: string;
};
export function StartBouquet({ flowers }: { flowers: Flower[] }) {
  const [choice, setChoice] = useState("");
  const picked = flowers.find((f) => f.id === choice) ?? flowers[0];
  return (
    <section
      id="design"
      className="design-start"
      aria-labelledby="design-title"
    >
      <div className="design-copy">
        <p className="eyebrow">Build a bouquet</p>
        <h2 id="design-title">
          Make it <em>personal.</em>
        </h2>
        <p>
          Choose a main flower here. In the builder, mix in more stems, pick a
          wrap and ribbon, and preview your bouquet.
        </p>
        <div
          role="group"
          aria-label="Choose a main flower"
          className="starter-options"
        >
          {flowers.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={picked.id === f.id}
              onClick={() => setChoice(f.id)}
              title={f.name + " · " + f.color}
              aria-label={f.name + " · " + f.color}
            >
              <Image src={f.image} unoptimized alt="" width={76} height={76} />
            </button>
          ))}
        </div>
        <p className="picked-stem" aria-live="polite">
          <strong>{picked.name}</strong>
          <span>
            <i aria-hidden style={{ background: tint(picked.color) }} />
            {picked.color} · {money(picked.price)} per stem
          </span>
        </p>
        <ActionLink href={"/custom-bouquet?stem=" + picked.id}>
          Start with this flower
        </ActionLink>
      </div>
      <div className="stem-portrait">
        <Image
          key={picked.id}
          className="reveal"
          src={picked.image}
          alt={picked.alt}
          unoptimized
          width={650}
          height={720}
        />
      </div>
    </section>
  );
}
