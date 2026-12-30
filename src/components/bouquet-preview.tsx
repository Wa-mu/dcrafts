import { useId } from "react";
import { type BouquetDesign, sampleBlooms, tint } from "@/lib/bouquet";

function Bloom({ name, ink }: { name: string; ink: string }) {
  const rose = /rose|peony|carnation|marigold/i.test(name);
  const long = /lily|iris|orchid|daffodil/i.test(name);
  const sun = /sunflower/i.test(name);
  const cluster = /hydrangea|lavender/i.test(name);
  const cup = /tulip|calla/i.test(name);
  const petals = rose
    ? 8
    : long
      ? 6
      : sun
        ? 17
        : /cosmos|poppy|anemone|cherry|forget/i.test(name)
          ? 6
          : 12;
  const fill = "url(#" + ink + ")";
  if (cup)
    return (
      <g fill={fill} stroke="#68273f" strokeOpacity=".2">
        <path d="M-19 -8Q-20 -26 -3 -36 Q15 -26 21 -6L0 17Z" />
        <path d="M0 25Q-36 23 -27 -29Q-5 -21 9 6Z" />
        <path d="M-8 24Q-13 -6 28 -31Q34 24 -8 24" />
      </g>
    );
  if (cluster)
    return (
      <g>
        {Array.from({ length: 13 }, (_, i) => {
          const a = 2.4 * i,
            r = Math.sqrt(i) * 7;
          return (
            <g
              key={i}
              transform={`translate(${r * Math.cos(a)} ${r * Math.sin(a)})`}
            >
              {[0, 90, 180, 270].map((deg) => (
                <ellipse
                  key={deg}
                  rx="5"
                  ry="7"
                  cy="-5"
                  transform={`rotate(${deg})`}
                  fill={fill}
                />
              ))}
              <circle r="2.4" fill="#ffda84" />
            </g>
          );
        })}
      </g>
    );
  return (
    <g>
      {Array.from({ length: rose ? 3 : 1 }, (_, layer) => (
        <g
          key={layer}
          transform={`rotate(${layer * 23}) scale(${1 - layer * 0.28})`}
        >
          {Array.from({ length: petals }, (_, i) => (
            <g key={i} transform={`rotate(${(i * 360) / petals})`}>
              <path
                fill={fill}
                stroke="#562637"
                strokeOpacity=".12"
                d={
                  rose
                    ? "M0 8C-34 -18 -13 -37 4 -31Q28 -30 0 8"
                    : long
                      ? "M0 5Q-23 -16 1 -37Q19 -11 0 5"
                      : "M0 1C-7 -8 -12 -33 0 -33 C12 -33 7 -8 0 1"
                }
              />
              <path
                d="M0 -6 Q-3 -18 0 -27"
                fill="none"
                stroke="white"
                strokeWidth="1.5"
                strokeOpacity=".25"
              />
            </g>
          ))}
        </g>
      ))}
      {rose ? (
        <path
          d="M-8 4C-13 -12 14 -10 6 2 Q-2 9 -3 -1"
          fill={fill}
          stroke="#6b293c"
          strokeOpacity=".4"
          strokeWidth="2"
        />
      ) : (
        <g>
          <circle r={sun ? 14 : 9} fill={sun ? "#65432e" : "#db8b24"} />
          {Array.from({ length: 18 }, (_, i) => (
            <circle
              key={i}
              r={1.6}
              fill={sun ? "#ae7841" : "#ffdc69"}
              cx={Math.cos(2.4 * i) * Math.sqrt(i) * (sun ? 2.9 : 1.85)}
              cy={Math.sin(2.4 * i) * Math.sqrt(i) * (sun ? 2.9 : 1.85)}
            />
          ))}
        </g>
      )}
    </g>
  );
}

export function BouquetPreview({ design }: { design: BouquetDesign }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const flowers = sampleBlooms(design.blooms);
  const total = design.blooms.reduce((sum, b) => sum + b.quantity, 0);
  if (!flowers.length) return null;
  const main = flowers[0].main ? flowers[0] : undefined;
  const n = flowers.length;
  const radius = Math.min(46, 107 / Math.sqrt(n));
  const points = flowers
    .map((flower, i) => {
      if (main && i === 0)
        return { ...flower, i, x: 160, y: 94, featured: true };
      if (main && n <= 9) {
        // Fan a small bouquet out behind its center so the wrap doesn't
        // hide the second flower in a two-stem arrangement.
        const angle =
          n === 2
            ? -2.6
            : n === 3
              ? i === 1
                ? -2.7
                : -0.44
              : ((i - 1) * 2 * Math.PI) / (n - 1) - Math.PI / 2;
        return {
          ...flower,
          i,
          featured: false,
          x: 160 + 80 * Math.cos(angle),
          y:
            89 +
            Math.min(43, Math.max(radius * 1.15 - 83, 54 * Math.sin(angle))),
        };
      }
      const angle = i * 2.4 - 0.65;
      const d = n === 1 ? 0 : Math.sqrt((i + 0.28) / n);
      return {
        ...flower,
        featured: false,
        i,
        x: 160 + Math.cos(angle) * d * (116 - radius * 0.55),
        y: Math.max(
          radius * 1.15 + 6,
          89 + Math.sin(angle) * d * (79 - radius * 0.55),
        ),
      };
    })
    .sort((a, b) => Number(a.featured) - Number(b.featured) || a.y - b.y);
  const paper = "url(#" + id + "paper)";
  const bow = "url(#" + id + "bow)";
  const caption =
    (main ? "Main flower · " + main.name + " (" + main.color + "). " : "") +
    design.blooms
      .map((b) => b.quantity + " × " + b.name + " (" + b.color + ")")
      .join(", ") +
    ". " +
    design.wrap +
    " wrap, " +
    design.ribbon +
    " ribbon.";
  return (
    <figure className="bouquet-preview">
      <svg
        viewBox="0 0 320 310"
        role="img"
        aria-label={"Bouquet preview. " + caption}
      >
        <defs>
          {[
            ...flowers.map((f, i) => ({
              key: String(i),
              color: tint(f.color),
            })),
            { key: "paper", color: tint(design.wrap) },
            { key: "bow", color: tint(design.ribbon) },
          ].map(({ key, color }) => (
            <linearGradient id={id + key} key={key} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor={`color-mix(in srgb, ${color} 78%, white)`} />
              <stop offset=".34" stopColor={color} />
              <stop
                offset=".85"
                stopColor={`color-mix(in srgb, ${color} 76%, #48283b)`}
              />
              <stop offset="1" stopColor={color} />
            </linearGradient>
          ))}
          <linearGradient id={id + "light"} x2="0" y2="1">
            <stop stopColor="#fff" stopOpacity=".5" />
            <stop offset=".4" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#492934" stopOpacity=".24" />
          </linearGradient>
          <pattern
            id={id + "grain"}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 0L5 5M0 5L5 0"
              stroke="white"
              strokeOpacity=".46"
              strokeWidth=".65"
            />
          </pattern>
        </defs>
        <ellipse cx="165" cy="291" rx="61" ry="5" fill="#8c5849" opacity=".1" />
        <g
          stroke="#996153"
          strokeOpacity=".24"
          strokeLinejoin="round"
          fill={paper}
        >
          <path d="M159 239L27 111L55 65L95 70L146 14L177 41L235 35L250 81L294 104Z" />
          <path
            d="M159 239L27 111L55 65L95 70L146 14L177 41L235 35L250 81L294 104Z"
            fill="white"
            opacity=".36"
          />
          <path d="M161 239L56 76L115 49L173 82L245 60L270 126Z" />
        </g>
        {[23, 52, 80, 107, 136, 166, 195, 222, 251, 278].map((x, i) => (
          <g
            key={x}
            transform={`translate(160 222) rotate(${(x - 150) * 0.35})`}
          >
            <path
              d="M0 0Q-9 -90 0 -143"
              stroke="#52724b"
              strokeWidth="3"
              fill="none"
            />
            <path
              d="M-3 -80Q-37 -109 -19 -152Q6 -127 -3 -80"
              fill={i % 2 ? "#77926a" : "#4c7656"}
            />
            <path d="M-3 -80L-17 -138" stroke="#e6ecc5" opacity=".52" />
          </g>
        ))}
        {points.map((p) => (
          <path
            key={p.i}
            d={`M160 228 L${p.x} ${p.y}`}
            stroke="#587650"
            strokeWidth="4"
          />
        ))}
        {points.map((p) => (
          <g
            key={p.i}
            transform={`translate(${p.x} ${p.y}) scale(${(radius * (p.featured ? 1.26 : 1)) / 33}) rotate(${p.featured ? 0 : (p.i % 5) * 13 - 22})`}
          >
            <circle cy="4" r="29" fill="#4c322a" opacity=".13" />
            <Bloom name={p.name} ink={id + p.i} />
          </g>
        ))}
        <g
          fill={paper}
          stroke="#916153"
          strokeOpacity=".25"
          strokeLinejoin="round"
        >
          <path d="M142 219L112 284L149 278L160 292L208 279L179 218Z" />
          <path
            d="M142 219L112 284L151 264L160 292L174 222"
            fill="#6d3b37"
            opacity=".14"
          />
          <path d="M139 229L24 131L71 115L197 205L178 232Z" />
          <path
            d="M139 229L24 131L71 115L197 205L178 232Z"
            fill={`url(#${id}light)`}
          />
          <path d="M139 229L200 149L255 124L297 145L178 231Z" />
          <path
            d="M139 229L200 149L255 124L297 145L178 231Z"
            fill={`url(#${id}light)`}
          />
          <path d="M142 227L60 149L123 166L179 230Z" />
          <path
            d="M143 225L218 166L257 160L178 230Z"
            fill="white"
            opacity=".3"
          />
          {design.wrap.toLowerCase().includes("mesh") && (
            <path
              d="M139 229L24 131L71 115L158 185L255 124L297 145L178 231Z"
              fill={`url(#${id}grain)`}
            />
          )}
        </g>
        <g
          fill={bow}
          stroke="#633436"
          strokeOpacity=".23"
          strokeLinejoin="round"
        >
          <path d="M157 219Q117 227 92 269L111 262L117 278Q125 247 166 229M158 225Q186 256 219 270L213 255L234 250Q189 243 167 218Z" />
          <path d="M161 224C122 176 87 199 112 230Q123 242 161 224M163 224C201 181 235 202 210 231Q197 242 163 224" />
          <path
            d="M152 223Q99 201 114 226Q126 237 152 223M171 224Q218 202 208 227Q195 239 171 224"
            fill="#612636"
            opacity=".22"
          />
          <rect x="150" y="213" width="22" height="22" rx="7" />
          <rect
            x="150"
            y="213"
            width="22"
            height="22"
            rx="7"
            fill={`url(#${id}light)`}
          />
        </g>
      </svg>
      <figcaption>
        Sample illustration ·{" "}
        {total > 25 ? "Showing 25 of " + total + " stems. " : ""}Handmade colors
        and placement may vary.
      </figcaption>
    </figure>
  );
}
