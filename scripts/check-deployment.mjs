import { isIP } from "node:net";
import { pathToFileURL } from "node:url";

function hostedOrigin(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (value === url.origin || value === url.origin + "/") &&
      url.hostname.includes(".") &&
      url.hostname.length <= 253 &&
      url.hostname.split(".").every((label) =>
        /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label),
      ) &&
      !isIP(url.hostname) &&
      !url.hostname.endsWith(".localhost")
    );
  } catch {
    return false;
  }
}

// A configuration check only. Supabase authenticates the credentials at runtime.
function matchesKey(value, role, project) {
  if (!value || value.trim() !== value) return false;
  const prefix = role === "anon" ? "sb_publishable_" : "sb_secret_";
  if (value.startsWith(prefix))
    return /^[\w-]{16,}$/.test(value.slice(prefix.length));
  try {
    const parts = value.split(".");
    if (parts.length !== 3 || !parts.every(Boolean)) return false;
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );
    return payload.role === role && (!project || payload.ref === project);
  } catch {
    return false;
  }
}

export function deploymentErrors(env) {
  const errors = [];
  const site = env.NEXT_PUBLIC_SITE_URL;
  const backend = env.NEXT_PUBLIC_SUPABASE_URL;
  const studioPreview =
    env.VERCEL === "1" &&
    env.VERCEL_ENV === "preview" &&
    !site && !backend &&
    !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
    !env.SUPABASE_SERVICE_ROLE_KEY;
  if (!studioPreview) {
    if (!hostedOrigin(site))
      errors.push("NEXT_PUBLIC_SITE_URL must be the HTTPS app origin.");
    if (!hostedOrigin(backend))
      errors.push("NEXT_PUBLIC_SUPABASE_URL must be the HTTPS project origin.");
    else if (new URL(backend).origin === (site || "").replace(/\/$/, ""))
      errors.push("Use distinct application and Supabase origins.");
    const ref = backend?.match(/^https:\/\/([\w-]+)\.supabase\.co\/?$/)?.[1];
    if (!matchesKey(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, "anon", ref))
      errors.push(
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY requires a publishable or matching anon key.",
      );
    if (!matchesKey(env.SUPABASE_SERVICE_ROLE_KEY, "service_role", ref))
      errors.push(
        "SUPABASE_SERVICE_ROLE_KEY requires a server-only credential for proof uploads.",
      );
  }
  if (env.DCRAFTS_LOCAL_DEMO && env.DCRAFTS_LOCAL_DEMO !== "false")
    errors.push("Disable DCRAFTS_LOCAL_DEMO on hosted builds.");
  if (
    Object.entries(env).some(
      ([name, value]) =>
        name.startsWith("NEXT_PUBLIC_") &&
        value &&
        (value === env.SUPABASE_SERVICE_ROLE_KEY ||
          value.startsWith("sb_secret_") ||
          matchesKey(value, "service_role")),
    )
  )
    errors.push("Remove server credentials from public variables.");
  return errors;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const hosted = process.env.VERCEL === "1" || process.env.NETLIFY === "true";
  if (hosted || !process.argv.includes("--if-hosted")) {
    const errors = deploymentErrors(process.env);
    if (errors.length) {
      console.error("Deployment configuration failed.\n" + errors.join("\n"));
      process.exitCode = 1;
    } else
      console.log(
        "Deployment configuration passed local checks. Verify live access separately.",
      );
  }
}
