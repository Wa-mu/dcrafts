# D’Crafts UI/UX improvement plan

**Goal:** A shopper on a phone can find an available bouquet, understand its price and preparation time, and place an order. A staff member on a tablet can find an SKU, record a sale, and recognize whether it succeeded.

Build on the existing [implementation plan](IMPLEMENTATION_PLAN.md) and [design system](DESIGN_SYSTEM.md). Keep the owner’s photography, rose/cream palette, existing routes and server-authoritative quote and order flows. The findings below come from source review. Record actual browser measurements before changing styles.

## 1. Shared controls and motion · P02/P10

Start in `src/app/globals.css`, `src/components/ui.tsx` and `navigation.tsx`. Buttons already have a 44px minimum height. The shared `.button` also supplies top margin, so buttons carry form spacing into compact toolbars. Move spacing to the parent layout and define primary, secondary, text and destructive controls.

- Use 48px minimum height for mobile checkout and add-to-cart actions, 44px for standard buttons and form fields, and 44×44px hit areas for standalone icon controls. Start with 8px between adjacent targets. Keep small icons visually compact inside the hit area.
- Give controls visible focus, pressed, disabled and pending states. Use a short color change for press feedback and a 150–200ms fade for opening filters. Under reduced motion, change states immediately. Keep success and error text visible independently of animation.
- **Pass:** Measure rendered controls at 320px and 390px. Tab from navigation to the primary action at 200% zoom. Focus stays visible above the bottom navigation and button labels stay readable while submitting.

## 2. Shop search and filters · P04

In `src/app/shop/page.tsx`, search, category, color, occasion, maximum price and sort share one wrapping form. Inputs have a fixed 12rem width. The same empty message appears for an unpublished catalog and a search with no matches.

- Keep search immediately visible. On mobile give it the available width and group secondary criteria under **Filters (n)**. On desktop let search grow, size price for a currency amount, and give selects room for their longest label. Keep the existing GET parameters so filtered results remain shareable.
- Show result count, active filters and individual removal actions. **Clear filters** should preserve search text; **Reset search** should clear everything. An empty catalog should explain availability, while zero matches should offer recovery.
- **Pass:** With local synthetic products, search by flower, combine color and price, remove color, open a result, then go Back. The URL, controls and count agree throughout. Repeat with keyboard only, a long category name and zero products.

## 3. Product choice, cart and checkout · P04/P05/P09

Work in `configure.tsx`, `basket.tsx` and the order detail route. The earliest valid date currently surfaces during quote review, and the basket renders a separate Remove action for each row.

- Place selected variant, available quantity, preparation time and estimated price together above Add to cart. Expose required bouquet choices before submission. Label each quantity and removal action with the item name for assistive technology.
- Show the earliest known date near the date field. On quote rejection, preserve entries, focus the field needing attention and announce the correction. Distinguish the cart estimate, reviewed total and confirmed order number. Keep the same command key when retrying an unchanged order.
- **Pass:** Configure a bouquet, edit quantity, sign in, recover from an invalid date and review a changed price. A double tap or network retry produces one order. At 320px, the software keyboard and fixed navigation leave the focused field and submit action reachable.

## 4. Staff workflows · P06/P07/P08

The admin page uses expandable editors with repeated Save buttons and a page-level save result. POS selects a variant by ID through a datalist. Start with the frequent tasks of editing a product, finding an order and ringing up a sale.

- Prepopulate the selected record, give each submit button its task name, and return focus and feedback to the editor that submitted. Keep refund, archive and inventory adjustments visually distinct and show the affected item and consequence before confirmation.
- Let staff search by SKU or product name and show variant, available stock and unit price in results. Keep the selected basket, total and change visible together on tablet. Preserve the existing cash, refund and ledger calculations.
- **Pass:** With an authorized test account, edit one variant without re-entering its unchanged fields, find an order, and record a two-item cash sale. Verify the receipt, focus after save, offline message and repeat-submit behavior.

## Verification and order of work

Ship the four increments in sequence. First capture screenshots and a keyboard walkthrough of shop, product, cart and POS. Use isolated fixtures for populated, unavailable and empty states. Extend `tests/browser-smoke.mjs` for the interactions above, retaining its existing cart, redirect and offline checks. Check layouts at 320, 375, 390, 768, 1024 and 1440px; check text contrast against the existing design-system thresholds. Run lint, typecheck and build after each increment.

For the final usability check, ask a shopper to find a bouquet within a budget and the owner to ring up a sale without coaching. Record completion, wrong turns and any intervention against the baseline. Record authenticated checks separately if Google sign-in or admin access is pending.

**Next planning topic:** Finance gets a separate plan after this UI/UX review. Use the existing payment ledger, POS receipts, refunds and daily sales report as its starting point.
