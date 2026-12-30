# UI/UX system

Proposed D'Crafts identity: warm modern boutique, elegant and handmade. Tagline: Flowers that never fade. Layout should be clear and restrained; use real product photos and avoid fake testimonials. Owner branding may override proposed visual defaults.

| Token | Value/usage |
|---|---|
| Primary rose | #D88C9A decorative/accent |
| Deeper rose | #945365 links/selected states; verify contrast |
| Blush | #F8E1E7 surfaces |
| Cream | #FFF9F3 canvas |
| Sage | #A8B5A2 decorative |
| Charcoal | #302B2B body/action text |
| White | #FFFFFF cards |
| Fonts | Plus Jakarta Sans body, Playfair Display display headings; fallback system |
| Spacing | 4/8/12/16/24/32/48 px; max content width ~1280px |
| Radius | 12–20px; subtle shadows and borders; avoid excessive gradients |

Use semantic tokens for text, surface, border, accent, focus, success/error/warning. Meet WCAG AA contrast (4.5:1 normal text, 3:1 large text); do not assume all palette pairs pass. Confirm keyboard focus, reduced motion, 44px touch targets, accessible labels and status announcements.

## Layout and component behavior

- Desktop: compact top nav, logo, search, account/cart, category links; wide hero and 3–4 column catalog; filters on sidebar; admin sidebar.
- Mobile: header, 2-column catalog or 1 at narrow widths, bottom nav Home/Shop/Custom/Cart/Me, sticky product add-to-cart, safe-area padding, non-obscured checkout. At 320–390px no horizontal overflow. Tablet uses flexible 2–3 columns and split POS if room.
- Homepage: photo-led hero, category cards, featured collection, custom bouquet call-to-action, factual about/contact/Instagram.
- Product detail: image gallery, price, description/dimensions, variant swatches with text labels, quantity, stock/lead time, customization and sticky cart action.
- Auth: centered, uncluttered sign in/sign up pages with Continue with Google, guest browse, privacy/terms links; communicate errors and preserve cart safely.
- Cart/checkout: edit quantity, show itemized server-confirmed total, delivery choice/fee, address, requested date, payment step, confirmation and status timeline.
- Admin: clear table/card modes, filters, date/channel selection, useful empty states, responsive dialogs, destructive confirmation with consequences. POS tablet split product list and basket, mobile stacked cart; cash/change errors obvious.
- Every async region gets skeleton/loading, empty, error/retry and success states. Use accessible form labels and inline field errors. Avoid duplicate submission; disable only while submitting and allow retry.
- Product images optimized responsive size, stable aspect ratio, descriptive alt, no hotlinked unlicensed stock. Use placeholder images clearly until owner photos provided.

Check at 320, 375, 390, 768, 1024 and 1440px; keyboard, screen reader landmarks, 200% zoom, and low-speed mobile connection. Respect prefers-reduced-motion; use animations ~150–250ms only where useful.
