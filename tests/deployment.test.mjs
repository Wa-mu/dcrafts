import assert from "node:assert/strict";
import test from "node:test";
import { deploymentErrors } from "../scripts/check-deployment.mjs";

const env = {
  NEXT_PUBLIC_SITE_URL: "https://shop.example.org",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_" + "x".repeat(22),
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_" + "y".repeat(22),
};
test("only an empty Vercel preview can build without shop settings", () => {
  const preview = { VERCEL: "1", VERCEL_ENV: "preview" };
  assert.deepEqual(deploymentErrors(preview), []);
  assert.ok(deploymentErrors({ ...preview, VERCEL_ENV: "production" }).length);
  for (const [name, value] of Object.entries({
    ...env,
    DCRAFTS_LOCAL_DEMO: "true",
    NEXT_PUBLIC_OTHER: env.SUPABASE_SERVICE_ROLE_KEY,
  }))
    assert.ok(deploymentErrors({ ...preview, [name]: value }).length);
});
test("hosted builds require separate HTTPS origins and all credentials", () => {
  assert.deepEqual(deploymentErrors(env), []);
  for (const key of Object.keys(env))
    assert.ok(deploymentErrors({ ...env, [key]: "" }).length);
  for (const site of [
    "http://localhost:3000",
    "https://127.0.0.1",
    "https://a.localhost",
    "https://localhost.",
    "https://shop.localhost.",
    "https://shop..example.org",
    "https://-preview.example.org",
    "https://example.org/shop",
    env.NEXT_PUBLIC_SUPABASE_URL,
  ])
    assert.ok(deploymentErrors({ ...env, NEXT_PUBLIC_SITE_URL: site }).length);
  assert.ok(deploymentErrors({ ...env, DCRAFTS_LOCAL_DEMO: "true" }).length);
});
test("reject public server credentials without printing them", () => {
  const errors = deploymentErrors({
    ...env,
    NEXT_PUBLIC_OTHER: env.SUPABASE_SERVICE_ROLE_KEY,
  });
  assert.ok(errors.length);
  assert.ok(!errors.join("").includes(env.SUPABASE_SERVICE_ROLE_KEY));
});
test("legacy keys must match project and role", () => {
  const key = (role, ref = "example") =>
    "header." +
    Buffer.from(JSON.stringify({ role, ref })).toString("base64url") +
    ".fixture";
  const legacy = {
    ...env,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key("anon"),
    SUPABASE_SERVICE_ROLE_KEY: key("service_role"),
  };
  assert.deepEqual(deploymentErrors(legacy), []);
  for (const value of [key("anon", "wrong"), key("service_role"), "invalid"])
    assert.ok(
      deploymentErrors({
        ...legacy,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: value,
      }).length,
    );
});
