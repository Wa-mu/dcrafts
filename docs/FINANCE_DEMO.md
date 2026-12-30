# Local finance walkthrough

Follow [the README](../README.md) to start the demo on 127.0.0.1. The runner loads the local Supabase keys in memory. It creates two synthetic users, checks their demo markers, grants the local staff user access and loads sample stock and orders once. Both roles sign in through Supabase. The regular admin guard and database policies still apply. Keep demo mode on this computer. Never expose the server through a tunnel or reuse these identities outside the demo.

## Check the sample day

Use the Manila date of the first seed. Open [demo sign-in](http://127.0.0.1:3000/login) and choose **Open staff finance**.

1. **Overview** shows ₱1,350 in receipts. The ₱600 counter sale received ₱1,000 and gave ₱400 change. Instagram contributed ₱750. A ₱760 website order awaits payment. The CSV uses signed integer centavos and includes a separate summary row. Sum the appropriate metric column over detail rows only.
2. **Cash close** includes an ₱80 shop expense. Enter ₱500 opening cash and ₱1,000 counted. The preview shows ₱1,020 expected and a ₱20 shortage. Saving freezes the count. Later transactions link to the original close and another count requires a reason.
3. **Transfers** matches the Instagram payment using a fictional merchant nickname, reference `DEMO-IG-750`, ₱750 and the seed date. A different amount or date needs review. Use **Correct or recheck** to preserve the earlier entry.
4. **Expenses** can link a courier fee to an order number. Mark a cash expense paid from the drawer only once. Use **Reverse entry** to correct it.
5. **Standard costs** lets staff revise rates on a chosen date. The initial two fulfilled orders have ₱465 combined item costs and ₱885 estimated contribution before overhead. Complete another order to see new costs applied. Missing costs exclude the whole order and its linked postings from contribution. A refund counts in the posting period and leaves the original item's cost intact.
6. Switch to the shopper account. Try [Mixed Garden](http://127.0.0.1:3000/shop/demo-garden), choose a wrap and ribbon, and check out with fictional details. Never send money. A test transfer image can be reviewed by the demo staff account.

Outside the local demo, contribution is off by default. Confirm costs, labor, returns, damaged stock and closure practices with the owner before setting `DCRAFTS_CONTRIBUTION=true`. Reconcile a representative day against the drawer and the merchant statement before rollout.

## Build a mixed bouquet

Open [Build a bouquet](http://127.0.0.1:3000/custom-bouquet) and choose from 20 pipe-cleaner stems. Add two Blush Daisies and one Velvet Rose. Pick Woven mesh and Rose velvet. The sample total is ₱455. Add it to the cart and use **Edit bouquet** to remove one daisy. Checkout should confirm ₱335. Increasing the cart quantity makes additional copies of that whole bouquet.

The builder uses in-stock variants from ready-made products in the `single-stems` or `demo-stems` category without extra option groups. The studio can manage the made-to-order product with slug `bouquet-finishing`, its single assembly variant, lead time and finish options through the catalog editor. This product is hidden from standalone purchase. The server checks stock across bouquets and loose stems and records the bouquet number with each order item.

## Photos

The 25 shop listings include five arrangements and 20 single stems. Four owner-supplied studio photos remain in `public/images`. The 20 single stems and two additional arrangements use [generated sample images and prompts](../scripts/demo/flowers/README.md). Replace sample listings with owner-approved products before publishing a live catalog.

## Browser verification

For the original sample totals, run these commands on the first seed date before adding sales. The Chrome test uses a temporary profile and checks the sample cart, both roles, all five finance views and the export.

```powershell
$env:SMOKE_BASE_URL="http://127.0.0.1:3000"
$env:SMOKE_DEMO="1"
node tests/browser-smoke.mjs
```
