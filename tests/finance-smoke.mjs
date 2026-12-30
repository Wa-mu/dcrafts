import assert from "node:assert/strict";

// Run via browser-smoke.mjs on a freshly seeded local demo.
export async function financeSmoke({ navigate, evalJs, cdp, sleep, baseUrl }) {
  assert.equal(baseUrl, "http://127.0.0.1:3000");
  const go = (path) => navigate(cdp, baseUrl + path);
  const js = (expr) => evalJs(cdp, expr);
  const content = () => js('document.querySelector("main").innerText');
  const size = (width) =>
    cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 920,
      deviceScaleFactor: 1,
      mobile: width < 750,
    });
  async function login(role, path) {
    await go("/login");
    await js('document.querySelector("button[value=' + role + ']").click()');
    for (let i = 0; i < 40; i++) {
      await sleep(150);
      if ((await js("location.pathname")) === path) return;
    }
    throw new Error("Local demo login failed: " + (await content()));
  }
  await go("/shop");
  assert.equal(await js('document.querySelectorAll(".tile").length'), 6);
  await go("/shop/demo-garden");
  assert.equal(
    await js('document.querySelectorAll(".product-gallery img").length'),
    2,
  );
  await js(
    'document.querySelectorAll("fieldset select").forEach(s=>{s.selectedIndex=1;s.dispatchEvent(new Event("change",{bubbles:true}))})',
  );
  await sleep(200);
  await js('document.querySelector(".purchase button").click()');
  await sleep(200);
  await go("/cart");
  assert.match(await content(), /Mixed Garden/);
  await login("buyer", "/shop");
  assert.equal(
    await js('fetch("/admin/reports/export").then(r=>r.status)'),
    404,
  );
  await size(1280);
  await login("staff", "/admin/reports");
  await sleep(400);
  assert.match(await content(), /1,350\.00/);
  assert.match(await content(), /885\.00/);
  assert.match(await content(), /760\.00/);
  const csv = await js(
    'fetch(document.querySelector("a[download], a[href*=export]").href).then(r=>r.text())',
  );
  const summary = csv.trim().split("\r\n").at(-1);
  assert.match(summary, /"135000","8000","76000","0"/);
  assert.match(summary, /"88500","PHP"/);
  assert.doesNotMatch(csv, /Demo buyer|@dcrafts|00000000000/);
  const receipt = await js(
    'document.querySelector("a[href^=\'/account/orders/\']").getAttribute("href")',
  );
  await go(receipt);
  assert.match(await content(), /Order summary/i);
  await go("/admin/reports?channel=pos&method=cash");
  assert.match(await content(), /600\.00/);
  assert.doesNotMatch(await content(), /750\.00/);
  for (const width of [320, 768, 1280]) {
    await size(width);
    for (const [view, title] of Object.entries({
      overview: "Net collections",
      close: "Count the drawer",
      transfers: "DEMO-IG-750",
      expenses: "Sample studio supplies",
      costs: "Standard cost per unit",
    })) {
      await go("/admin/reports?view=" + view);
      const text = await content();
      assert.ok(
        text.includes(title),
        view + " missing " + title + ": " + text.slice(0, 250),
      );
      assert.ok(
        await js("document.documentElement.scrollWidth<=innerWidth"),
        "Overflow " + width + " " + view,
      );
      if (view === "close") {
        for (const [name, value] of [
          ["opening", 500],
          ["counted", 1000],
        ]) {
          await js(
            '(()=>{const input=document.querySelector("input[name=' +
              name +
              ']"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,' +
              value +
              ');input.dispatchEvent(new Event("input",{bubbles:true}));})()',
          );
        }
        await sleep(200);
        assert.match(await content(), /1,020\.00/);
        assert.match(await content(), /Short by ₱20\.00/);
      }
    }
  }
  console.log(
    "Sample shop, owner photos, cart, roles, cost coverage, finance views, cash preview and CSV PASSED.",
  );
}
