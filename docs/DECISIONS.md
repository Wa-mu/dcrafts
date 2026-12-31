# Decisions log

| ID | Status | Decision and reason |
|---|---|---|
| D01 | Proposed baseline | Next.js + Supabase for Vercel and managed backend |
| D02 | Proposed baseline | Google-only initial web sign-in/up through Supabase, future Apple support |
| D03 | Proposed baseline | One order/inventory model for website, Instagram, POS |
| D04 | Proposed baseline | Manual merchant QR first, hosted gateway later |
| D05 | Proposed baseline | PWA first, Expo native customer app later |
| D06 | Proposed baseline | Cream/rose/sage design, real owner assets pending |
| D07 | Required before launch | Vercel appropriate commercial plan or owner-approved alternative |
| D08 | Proposed baseline | Integer centavos, snapshot line items, stock reservation transactions |
| D09 | Implemented 2026-12-29 | Include the least expensive choice in every required option group when displaying starting prices, sorting and applying a budget. Prefer available variants when showing a price. The database still quotes the selected options and checks prices at confirmation. |
| D10 | Implemented locally 2026-12-30 | Use one staff-only activity query for the report and CSV. Count receipts and refunds by verification date, sales by fulfillment date and direct expenses on the later of expense or fulfillment. Exclude orders with incomplete costs from estimated contribution. Keep material costs on refunds. Owner approval is pending for return, damage and labor assumptions. |
| D11 | Implemented locally 2026-12-30 | Keep the sample catalog and two demo identities in local Docker Supabase. The loopback demo runner uses real Supabase sessions and existing policies. Keeping the seed separate from migrations protects hosted catalogs from sample data. |
| D12 | Implemented locally 2026-12-30 | Build each custom bouquet from single stems and one finishing variant. Keep the cart entry together, then expand it into numbered order items at quote time. This preserves per-stem inventory and cost snapshots and charges wrapping once per bouquet. |
| D13 | Implemented locally 2026-12-30 | Shop sizes are quantities of the same stem variant. Apply the stored unit price with no bundle discount. Loose stems and custom arrangements draw from the same stock. Pass the selected variant and quantity to the builder for optional mixing and finishing. |
| D14 | Implemented locally 2026-12-30 | Hosted npm builds check configuration before compiling, including the server credential used for private proof uploads. Preview builds request no indexing. Local and ordinary CI builds remain independent of hosted credentials. A mixed bouquet requires one active finishing variant so pricing is unambiguous. |
| D15 | Implemented locally 2026-12-30 | Use separate stocked color variants and existing option groups for wrap, ribbon and made-to-order flower colors. Keep the sample illustration local and independent from server pricing. Display at most 25 representative stems and retain all ordered quantities. |
| D16 | Implemented locally 2026-12-30 | Check the Supabase API from the host before launching the demo. Docker health checks alone missed an empty response on Windows. Only retry the local D'Crafts gateway after confirming its project label. Reuse a working demo on port 3000. |
| D17 | Implemented locally 2026-12-30 | Pick a main flower from the bouquet's existing variants. Default to the first addition and choose a remaining variant if removed. Mark its order snapshot after server validation. Quantity and pricing stay unchanged. Legacy carts without a selection remain valid. |
| D18 | Implemented locally 2026-12-30 | Use the root route as a long storefront page. Keep all four studio photos independent of the catalog. Show available products, gift links from occasion tags and a main flower picker that opens the builder with an existing variant ID. Hide the picker if assembly or pictured stems are unavailable. |

| D19 | Preview 2026-12-31 | Allow a studio page on Vercel previews without shop configuration so the owner can share a photo and Instagram link without publishing demo data. Require all shop settings for production or a configured preview. |

Record substantive changes as a new row with date, reason, consequences, status and owner approval if needed. Confirm actual owner inputs in PROJECT.md. Existing Instagram palette/catalog have not been inspected.
