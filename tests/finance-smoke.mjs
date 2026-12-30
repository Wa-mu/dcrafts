import assert from "node:assert/strict";

// Run via browser-smoke.mjs on a freshly seeded local demo.
export async function financeSmoke({ navigate, evalJs, cdp, sleep, baseUrl }) {
  assert.equal(baseUrl, "http://127.0.0.1:3000");
  async function go(path) {
    await navigate(cdp, baseUrl + path);
    if (path.startsWith("/custom-bouquet")) {
      for (let attempt = 0; attempt < 60; attempt++) {
        if (
          await js(
            '!!document.querySelector(".bouquet-layout:not([inert]) .stem-card")',
          )
        )
          return;
        await sleep(100);
      }
      throw new Error("Bouquet controls did not become ready");
    }
  }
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
  await go("/");
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await size(width);
    assert.ok(
      await js("document.documentElement.scrollWidth<=innerWidth"),
      "Landing overflow at " + width,
    );
    if (width >= 768) {
      assert.ok(
        await js(
          'new Set([...document.querySelectorAll(".page-guide a")].map(a=>a.offsetTop)).size===1',
        ),
        "Landing links wrapped at " + width,
      );
    }
    assert.ok(
      await js(
        "document.querySelector('.landing').offsetHeight > innerHeight*3",
      ),
      "Landing sections missing",
    );
  }
  assert.ok(
    await js(
      '[...document.querySelectorAll(".page-guide a")].every(link=>document.querySelector(link.hash))',
    ),
  );
  assert.equal(
    await js('document.querySelectorAll("#collection .tiles a").length'),
    4,
  );
  await js('document.querySelector("#questions summary").click()');
  assert.ok(await js('document.querySelector("#questions details").open'));
  const occasion = await js(
    'document.querySelector(".gifting a").getAttribute("href")',
  );
  await js('document.querySelectorAll(".starter-options button")[1].click()');
  await sleep(250);
  assert.ok(
    await js(
      'document.querySelectorAll(".starter-options button")[1].getAttribute("aria-pressed")==="true"',
    ),
  );
  const stem = await js(
    'document.querySelector(".picked-stem strong").innerText',
  );
  const link = await js(
    'document.querySelector("#design a").getAttribute("href")',
  );
  await go(link);
  assert.equal(
    await js('document.querySelector(".main-flower select").value'),
    new URL(link, baseUrl).searchParams.get("stem"),
  );
  assert.ok(
    (await js('document.querySelector(".stem-list").innerText')).includes(stem),
  );
  await go(occasion);
  assert.ok(await js('document.querySelectorAll(".tile").length>0'));
  console.log(
    "Landing layout, section links, FAQ, occasion filter and stem handoff PASSED.",
  );
  await go("/shop");
  assert.equal(await js('document.querySelectorAll(".tile").length'), 25);
  await go("/shop/demo-daisy");
  for (const width of [320, 390, 768, 1280]) {
    await size(width);
    assert.ok(
      await js("document.documentElement.scrollWidth<=innerWidth"),
      "Flower sizes overflow at " + width,
    );
  }
  const total = () =>
    js('document.querySelector(".purchase strong").textContent');
  assert.equal(await total(), "₱120.00");
  await js('document.querySelectorAll(".stem-sizes button")[1].click()');
  await sleep(150);
  assert.equal(await total(), "₱600.00");
  const preview = () =>
    js(
      'document.querySelector(".bouquet-preview svg")?.getAttribute("aria-label")',
    );
  const pick = async (selector, shade) => {
    await js(
      `(()=>{const s=document.querySelector(${JSON.stringify(selector)});s.value=[...s.options].find(o=>o.text.startsWith(${JSON.stringify(shade)})).value;s.dispatchEvent(new Event("change",{bubbles:true}))})()`,
    );
    await sleep(160);
  };
  await pick(".configure select", "Blue");
  assert.equal(await total(), "₱600.00");
  const mixed = await js(
    'document.querySelector(".configure fieldset a").getAttribute("href")',
  );
  await js('document.querySelectorAll(".stem-sizes button")[2].click()');
  await sleep(150);
  assert.equal(await total(), "₱1,200.00");
  await js('document.querySelector(".purchase button").click()');
  await sleep(150);
  assert.equal(
    await js(
      'JSON.parse(localStorage.getItem("dcrafts-cart-v1"))[0].line.quantity',
    ),
    10,
  );
  await js('localStorage.removeItem("dcrafts-cart-v1")');
  await go(mixed);
  assert.match(await content(), /5 stems/);
  assert.match(await preview(), /5 × Blush Daisy \(Blue\)/);
  assert.match(await preview(), /Main flower · Blush Daisy \(Blue\)/);
  await pick(".finish-option select", "Lavender");
  await pick(".finish-option + .finish-option select", "Pink");
  assert.match(await preview(), /Lavender paper wrap, Pink satin ribbon/);
  await pick(".stem-card[data-picked=true] select", "Pink");
  await js(
    "document.querySelector('button[aria-label=\"Add Blush Daisy\"]').click()",
  );
  await sleep(200);
  assert.match(await preview(), /Blush Daisy \(Pink\)/);
  assert.match(await preview(), /Blush Daisy \(Blue\)/);
  assert.match(
    await js('document.querySelector(".stem-list").innerText'),
    /Blush Daisy/,
  );
  await pick(".main-flower select", "Blush Daisy · Pink");
  assert.match(await preview(), /Main flower · Blush Daisy \(Pink\)/);
  await js(
    "document.querySelector('button[aria-label=\"Remove all Blush Daisy Pink\"]').click()",
  );
  await sleep(180);
  assert.match(await preview(), /Main flower · Blush Daisy \(Blue\)/);
  await js(
    "document.querySelector('button[aria-label=\"Add Blush Daisy\"]').click()",
  );
  await sleep(180);
  await pick(".main-flower select", "Blush Daisy · Pink");
  const sample = await preview();
  await js('document.querySelector("#arrangement").requestSubmit()');
  await sleep(900);
  assert.equal(await preview(), sample);
  await go("/custom-bouquet?edit=0");
  assert.equal(await preview(), sample);
  await js('localStorage.removeItem("dcrafts-cart-v1")');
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
  assert.match(await preview(), /Mixed Garden/);
  await login("buyer", "/shop");
  await js('localStorage.removeItem("dcrafts-cart-v1")');
  await go("/custom-bouquet");
  assert.equal(
    await js('document.querySelectorAll(".stem-card").length'),
    20,
    (await content()).slice(0, 220),
  );
  assert.equal(
    await js(
      'Promise.all([...document.images].map(i=>{i.loading="eager";return i.decode()})).then(()=>new Set([...document.images].map(i=>i.src)).size)',
    ),
    20,
  );
  for (const width of [320, 390, 768, 1280]) {
    await size(width);
    assert.ok(
      await js("document.documentElement.scrollWidth<=innerWidth"),
      "Builder overflow at " + width,
    );
  }
  for (const label of [
    "Add Blush Daisy",
    "Add one Blush Daisy",
    "Add Velvet Rose",
  ]) {
    await js(`document.querySelector('button[aria-label="${label}"]').click()`);
    await sleep(120);
  }
  await js(
    'document.querySelectorAll(".finish-option select").forEach(s=>{s.selectedIndex=s.options.length-1;s.dispatchEvent(new Event("change",{bubbles:true}))})',
  );
  await sleep(250);
  assert.match(await content(), /455\.00/);
  await pick(".main-flower select", "Velvet Rose");
  assert.match(await preview(), /Main flower · Velvet Rose \(Red\)/);
  assert.match(await content(), /455\.00/);
  await size(320);
  assert.ok(
    await js("document.documentElement.scrollWidth<=innerWidth"),
    "Main flower overflow",
  );
  await size(1280);
  await js(
    'document.querySelector("#arrangement textarea").value="Congratulations"; document.querySelector("#arrangement").requestSubmit()',
  );
  await sleep(800);
  assert.match(await content(), /Custom bouquet · 3 stems/);
  assert.match(await content(), /Congratulations/);
  assert.match(await preview(), /Woven mesh wrap, Rose velvet ribbon/);
  await go("/custom-bouquet?edit=0");
  await js(
    "document.querySelector('button[aria-label=\"Remove one Blush Daisy\"]').click()",
  );
  await sleep(200);
  await js('document.querySelector("#arrangement").requestSubmit()');
  await sleep(800);
  assert.match(await content(), /335\.00/);
  await go("/checkout");
  await js(
    '(()=>{const f=document.querySelector(".order-form"); f.elements.name.value="Demo";f.elements.phone.value="00000000000";f.elements.date.value=f.elements.date.min;f.requestSubmit()})()',
  );
  await sleep(1200);
  assert.match(await content(), /Bouquet 1 · Velvet Rose/);
  assert.match(
    await js(
      "document.querySelector(\"[aria-label='Review order']\").innerText",
    ),
    /Velvet Rose[^×]+× 1\s*Main flower/,
  );
  assert.match(await content(), /Reviewed total\s*₱335\.00/);
  console.log("Single stems, mix, edit and server checkout quote PASSED.");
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
