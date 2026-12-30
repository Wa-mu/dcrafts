import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const demo = process.argv.includes("--demo") || process.env.SMOKE_DEMO === "1";
const baseUrl = demo ? "http://127.0.0.1:3000" : process.env.SMOKE_BASE_URL || "http://127.0.0.1:3006";
const chromePath =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

if (!fs.existsSync(chromePath)) {
  throw new Error(`Chrome binary not found at ${chromePath}`);
}

const debugPort = 9234;
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "dcrafts-smoke-"));

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForJson(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      // retry
    }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.events.has(msg.method)) {
        for (const fn of this.events.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.events.has(method)) this.events.set(method, []);
    this.events.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }
  close() {
    this.ws.close();
  }
}

async function evalJs(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(
      `JS eval error: ${JSON.stringify(res.exceptionDetails.exception || res.exceptionDetails)}`,
    );
  }
  return res.result?.value;
}

async function navigate(cdp, url) {
  const loaded = new Promise((resolve) => {
    const listener = () => {
      resolve();
    };
    cdp.on("Page.loadEventFired", listener);
    setTimeout(resolve, 6000);
  });
  await cdp.send("Page.navigate", { url });
  await loaded;
  await sleep(300);
}

const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

try {
  // 1. Verify static/PWA/SEO endpoints directly via fetch
  const assetChecks = [
    "/manifest.webmanifest",
    "/sw.js",
    "/offline.html",
    "/icons/flower-192.png",
    "/icons/flower-512.png",
    "/robots.txt",
    "/sitemap.xml",
  ];
  for (const p of assetChecks) {
    const res = await fetch(`${baseUrl}${p}`);
    assert.equal(res.status, 200, `${p} expected 200, got ${res.status}`);
  }
  const manifest = await (await fetch(`${baseUrl}/manifest.webmanifest`)).json();
  assert.equal(manifest.short_name, "D’Crafts");
  const robots = await (await fetch(`${baseUrl}/robots.txt`)).text();
  assert.match(robots, /Disallow: \/admin/);
  console.log("Static/PWA/SEO endpoints PASSED.");

  // 2. Connect CDP to headless Chrome
  const targets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`);
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  const cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await cdp.connect();

  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");

  const consoleErrors = [];
  const exceptions = [];
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") consoleErrors.push(p.args.map((a) => a.value ?? a.description).join(" "));
  });
  cdp.on("Runtime.exceptionThrown", (p) => {
    exceptions.push(p.exceptionDetails?.text || JSON.stringify(p.exceptionDetails));
  });

  const publicRoutes = [
    "/",
    "/shop",
    "/custom-bouquet",
    "/cart",
    "/login",
    "/about",
    "/contact",
    "/faq",
    "/privacy",
    "/terms",
    "/refund-policy",
    "/install",
  ];

  // 3. Desktop + Mobile layout, overflow, and accessibility shell checks
  for (const vp of [
    { name: "desktop", width: 1280, height: 800, mobile: false },
    { name: "mobile", width: 390, height: 844, mobile: true },
  ]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.mobile,
    });
    for (const route of publicRoutes) {
      await navigate(cdp, `${baseUrl}${route}`);
      // Allow lazy photos and cold Next image optimizations to finish before checking dimensions.
      await evalJs(cdp, `Promise.race([
        Promise.allSettled(Array.from(document.images, (img) => {
          img.loading = "eager";
          return img.decode();
        })),
        new Promise(resolve => setTimeout(resolve, 5000))
      ]).then(() => true)`);
      const info = await evalJs(
        cdp,
        `({
          path: location.pathname,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          hasMain: !!document.querySelector("main#content"),
          hasNav: !!document.querySelector('nav[aria-label="Main navigation"]'),
          hasSkip: !!document.querySelector("a.skip"),
          hasH1: !!document.querySelector("h1"),
          brokenImages: Array.from(document.images).filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src),
          textLen: document.body.innerText.trim().length,
        })`,
      );
      assert.ok(info.hasMain, `${vp.name} ${route}: missing main#content`);
      assert.ok(info.hasNav, `${vp.name} ${route}: missing main nav`);
      assert.ok(info.hasSkip, `${vp.name} ${route}: missing skip link`);
      assert.ok(info.hasH1, `${vp.name} ${route}: missing h1`);
      if (route === "/contact" || route === "/custom-bouquet") {
        const profiles = await evalJs(cdp, `Array.from(
          document.querySelectorAll('a[href*="instagram.com/"]'),
          a => [a.href, a.textContent.includes("@__dcrafts")]
        )`);
        if (route === "/contact") assert.ok(profiles.length, "Missing Instagram link");
        for (const profile of profiles) {
          assert.deepEqual(profile, ["https://www.instagram.com/__dcrafts/", true]);
        }
      }
      assert.equal(info.brokenImages.length, 0, `${vp.name} ${route}: broken images ${info.brokenImages.join(", ")}`);
      assert.ok(info.textLen > 10, `${vp.name} ${route}: empty body`);
      assert.ok(
        info.scrollWidth <= info.innerWidth + 1,
        `${vp.name} ${route}: horizontal overflow ${info.scrollWidth} > ${info.innerWidth}`,
      );
    }
    console.log(`${vp.name} viewport checks PASSED (${publicRoutes.length} routes).`);
  }

  // Compact filters, keyboard control sizes and URL-based recovery work with an empty catalog too.
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width, height: 844, deviceScaleFactor: 1, mobile: width < 750,
    });
    await navigate(cdp, baseUrl + "/shop?q=rose&color=Pink&max=400");
    const compact = width < 750;
    assert.equal(await evalJs(cdp, 'document.querySelector("#criteria").offsetHeight === 0'), compact);
    if (compact) {
      await evalJs(cdp, 'document.querySelector(".filter-toggle").focus()');
      for (const type of ["keyDown","keyUp"]) {
        await cdp.send("Input.dispatchKeyEvent", { type, key: " ", code: "Space", windowsVirtualKeyCode: 32 });
      }
      await sleep(200);
      assert.equal(await evalJs(cdp, 'document.querySelector(".filter-toggle").getAttribute("aria-expanded")'), "true");
    }
    const measures = await evalJs(cdp, `({
      fits: document.documentElement.scrollWidth <= innerWidth,
      targets: [...document.querySelectorAll(".shop-tools :is(input,button,select), .main-nav a")].filter(x => x.offsetWidth).every(x => x.offsetWidth >= 44 && x.offsetHeight >= 44),
      clear: [...document.querySelectorAll(".filter-feedback a")].find(a=>a.textContent==="Clear filters")?.getAttribute("href"),
      reset: [...document.querySelectorAll(".filter-feedback a")].find(a=>a.textContent==="Reset search")?.getAttribute("href"),
      color: document.querySelector('[aria-label="Remove Color Pink"]')?.getAttribute("href")
    })`);
    assert.deepEqual(measures, {fits:true, targets:true, clear:"/shop?q=rose", reset:"/shop", color:"/shop?q=rose&max=400"}, "Shop controls at "+width);
    if (width === 320 || width === 1440) {
      const custom = await evalJs(cdp, `getComputedStyle(document.querySelector('#criteria select')).appearance === 'base-select'`);
      if (!custom) continue;
      const point = await evalJs(cdp, `(() => {
        const select = document.querySelector('#criteria select');
        select.scrollIntoView({ block: "center" });
        const rect = select.getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      })()`);
      for (const type of ["mousePressed", "mouseReleased"]) {
        await cdp.send("Input.dispatchMouseEvent", { type, ...point, button: "left", clickCount: 1 });
      }
      await sleep(250);
      const menu = await evalJs(cdp, `(() => {
        const select = document.querySelector('#criteria select');
        const picker = getComputedStyle(select, "::picker(select)");
        return {
          open: select.matches(":open"),
          rounded: parseFloat(picker.borderRadius) > 0 && picker.borderRadius === getComputedStyle(select).borderRadius,
          exit: matchMedia("(prefers-reduced-motion: reduce)").matches ||
            !CSS.supports("transition-behavior: allow-discrete") || picker.transitionBehavior.includes("allow-discrete"),
          visible: picker.opacity === "1" && select.options[0].offsetHeight >= 44
        };
      })()`);
      assert.deepEqual(menu, { open: true, rounded: true, exit: true, visible: true }, "Open dropdown at " + width);
      for (const type of ["keyDown", "keyUp"]) {
        await cdp.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      }
      assert.equal(await evalJs(cdp, `document.querySelector("#criteria select").matches(":open")`), false);
    }
  }
  console.log("Shop filters and target sizes PASSED.");
  await cdp.send("Emulation.setDeviceMetricsOverride",{width:320,height:720,deviceScaleFactor:1,mobile:true});

  // 4. Guest cart persistence & removal across reload
  await navigate(cdp, `${baseUrl}/cart`);
  await evalJs(
    cdp,
    `localStorage.setItem("dcrafts-cart-v1", JSON.stringify([{ line: { variant: "00000000-0000-4000-8000-000000000999", quantity: 2 }, label: "Synthetic Rose / Blush", estimate: 35000 }]))`,
  );
  await navigate(cdp, `${baseUrl}/cart`);
  const cartText = await evalJs(cdp, `document.querySelector("main").innerText`);
  assert.match(cartText, /Synthetic Rose \/ Blush/);
  assert.match(cartText, /700\.00/);
  assert.equal(await evalJs(cdp,'document.querySelector("a[href=\'/checkout\']").offsetHeight >= 48'),true);
  await evalJs(cdp, `document.querySelector('[aria-label="Increase quantity for Synthetic Rose / Blush"]').click()`);
  await sleep(150);
  assert.match(await evalJs(cdp, 'document.querySelector(".subtotal").innerText'), /1,050\.00/);
  assert.equal(await evalJs(cdp,'document.querySelector(".cart-count").textContent'), "3");
  await evalJs(cdp,`document.querySelector('[aria-label="Remove Synthetic Rose / Blush"]').click()`);
  await sleep(200);
  const emptyText = await evalJs(cdp, `document.querySelector("main").innerText`);
  assert.match(emptyText, /Your basket is empty/);
  console.log("Guest cart persistence and removal PASSED.");

  // 5. Protected routes redirect unauthenticated browsers to /login
  const protectedRoutes = [
    "/admin",
    "/admin/pos",
    "/admin/reports",
    "/account",
    "/account/orders",
    "/checkout",
    "/favorites",
  ];
  for (const route of protectedRoutes) {
    await navigate(cdp, `${baseUrl}${route}`);
    // Wait up to 2.5s for streamed meta-refresh NEXT_REDIRECT to finish navigating
    let finalPath = "";
    for (let i = 0; i < 10; i++) {
      finalPath = await evalJs(cdp, `location.pathname`);
      if (finalPath === "/login") break;
      await sleep(250);
    }
    assert.equal(finalPath, "/login", `${route} expected redirect to /login, got ${finalPath}`);
  }
  console.log("Protected route redirects PASSED.");

  if (demo) {
    const { financeSmoke } = await import("./finance-smoke.mjs");
    await financeSmoke({navigate,evalJs,cdp,sleep,baseUrl});
  }

  // 6. Service worker registration, cache safety & offline fallback
  await navigate(cdp, `${baseUrl}/`);
  const swCheck = await evalJs(
    cdp,
    `(async () => {
      if (!("serviceWorker" in navigator)) return { state: "unsupported", keys: [] };
      const reg = await navigator.serviceWorker.ready;
      const cache = await caches.open("dcrafts-public-shell-v1");
      const reqs = await cache.keys();
      return {
        state: reg.active ? reg.active.state : "pending",
        keys: reqs.map((r) => new URL(r.url).pathname).sort(),
      };
    })()`,
  );
  assert.equal(swCheck.state, "activated", `Expected activated service worker, got ${swCheck.state}`);
  assert.deepEqual(
    swCheck.keys,
    ["/icons/flower-192.png", "/icons/flower-512.png", "/offline.html"],
    `Unexpected SW cache entries: ${JSON.stringify(swCheck.keys)}`,
  );

  // Confirm offline page is cached and renders offline message
  await navigate(cdp, `${baseUrl}/offline.html`);
  const offlineText = await evalJs(cdp, `document.body.innerText`);
  assert.match(offlineText.toLowerCase(), /offline/);

  // Apply offline emulation to both page and service worker targets if present
  const allTargets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`);
  const swTarget = allTargets.find((t) => t.type === "service_worker");
  let swCdp = null;
  if (swTarget) {
    swCdp = new CdpClient(swTarget.webSocketDebuggerUrl);
    await swCdp.connect();
    await swCdp.send("Network.enable");
    await swCdp.send("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
  }
  await cdp.send("Network.emulateNetworkConditions", {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  await navigate(cdp, `${baseUrl}/shop`);
  const offlineNavText = await evalJs(cdp, `document.body.innerText`);
  assert.match(offlineNavText.toLowerCase(), /offline/, `Offline navigation did not show fallback: ${offlineNavText}`);
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  if (swCdp) {
    await swCdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    swCdp.close();
  }
  console.log("Service worker, cache allowlist, and offline fallback PASSED.");

  assert.equal(
    exceptions.length,
    0,
    `Unexpected runtime exceptions: ${exceptions.join(" | ")}`,
  );
  assert.equal(
    consoleErrors.length,
    0,
    `Unexpected console errors: ${consoleErrors.join(" | ")}`,
  );
  console.log("Zero console errors and zero runtime exceptions.");
  cdp.close();
} finally {
  chrome.kill();
  await sleep(300);
  fs.rmSync(userDataDir, { recursive: true, force: true });
}
