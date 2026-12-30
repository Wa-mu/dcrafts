// Only the Docker project for this checkout. Never use .env.local for seeding.
import { execFileSync, execSync, spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

const env = parseEnv(
  execSync("npx --prefer-offline --yes supabase@3.8.0 status -o env", {
    encoding: "utf8",
  }),
);
if (
  env.API_URL !== "http://127.0.0.1:54321" ||
  !env.SERVICE_ROLE_KEY ||
  !env.ANON_KEY
) {
  throw new Error(
    "Start the local D’Crafts Supabase stack before running the demo.",
  );
}
const admin = createClient(env.API_URL, env.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
async function demoUser(role) {
  const email = role + "@dcrafts.example.invalid";
  // Auth can briefly retain a stale DB connection after a local restart.
  // Retry the read only. Never retry creating an identity.
  let users = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (
    let i = 0;
    i < 3 && users.error && (users.error.status ?? 0) >= 500;
    i++
  ) {
    await sleep(1000);
    users = await admin.auth.admin.listUsers({ perPage: 1000 });
  }
  if (users.error) throw users.error;
  const prior = users.data.users.find((u) => u.email === email);
  if (prior && prior.app_metadata.dcrafts_demo !== role)
    throw new Error("Reserved demo identity already in use.");
  if (prior) return prior.id;
  const result = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { name: "Demo " + role },
    app_metadata: { dcrafts_demo: role },
  });
  if (result.error) throw result.error;
  return result.data.user.id;
}

const staff = await demoUser("staff");
const buyer = await demoUser("buyer");
for (const name of [
  "bouquet-crimson-tulip",
  "bouquet-lavender-lilies",
  "bouquet-mixed-garden",
  "bouquet-mixed-garden-wide",
  ...readdirSync("scripts/demo/flowers")
    .filter((file) => file.endsWith(".webp"))
    .map((file) => file.slice(0, -5)),
]) {
  const dir = name.startsWith("bouquet-")
    ? "public/images"
    : "scripts/demo/flowers";
  const { error } = await admin.storage
    .from("product-photos")
    .upload(
      "demo/" + name + ".webp",
      readFileSync(dir + "/" + name + ".webp"),
      { contentType: "image/webp", upsert: true },
    );
  if (error) throw error;
}

execFileSync(
  "docker",
  [
    "exec",
    "-i",
    "supabase_db_dcrafts",
    "psql",
    "-X",
    "-q",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
    "-v",
    "staff=" + staff,
    "-v",
    "buyer=" + buyer,
  ],
  {
    input: readFileSync("scripts/demo/seed.sql"),
    stdio: ["pipe", "ignore", "inherit"],
  },
);
console.log("Local flower catalog and demo accounts ready.");
if (!process.argv.includes("--seed-only")) {
  const production = process.argv.includes("--production");
  for (const args of production ? [["build"], ["start"]] : [["dev"]]) {
    if (args[0] !== "build") args.push("-H", "127.0.0.1", "-p", "3000");
    const result = spawnSync(
      process.execPath,
      ["node_modules/next/dist/bin/next", ...args],
      {
        stdio: "inherit",
        env: {
          ...process.env,
          NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
          NEXT_PUBLIC_SUPABASE_URL: env.API_URL,
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.ANON_KEY,
          SUPABASE_SERVICE_ROLE_KEY: env.SERVICE_ROLE_KEY,
          DCRAFTS_LOCAL_DEMO: "true",
          DCRAFTS_CONTRIBUTION: "true",
        },
      },
    );
    if (result.status !== 0) {
      process.exitCode = result.status ?? 1;
      break;
    }
  }
}
