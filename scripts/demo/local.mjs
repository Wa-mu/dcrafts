import { execFileSync, execSync, spawnSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { readdirSync } from "node:fs";

const gateway = "supabase_kong_dcrafts";
const database = "supabase_db_dcrafts";
const cli = "npx --prefer-offline --yes supabase@3.8.0";
const auth = "http://127.0.0.1:54321/auth/v1/health";
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8" }).trim();

async function reachable() {
  try {
    const response = await fetch(auth, {
      signal: AbortSignal.timeout(2000),
      redirect: "error",
    });
    return response.ok && (await response.json()).name === "GoTrue";
  } catch {
    return false;
  }
}

async function waitForGateway(attempts) {
  for (let i = 0; i < attempts; i++) {
    if (await reachable()) return true;
    if (i + 1 < attempts) await sleep(1000);
  }
  return false;
}

async function ensureLocalStack() {
  const endpoint =
    process.env.DOCKER_HOST ||
    docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}");
  if (!/^(unix|npipe):\/\//.test(endpoint))
    throw new Error("Select a local Docker Desktop context for the demo.");
  if (
    spawnSync("docker", ["info"], { stdio: "ignore", timeout: 10000 })
      .status !== 0
  ) {
    console.log("Starting Docker Desktop…");
    execFileSync("docker", ["desktop", "start", "--timeout", "120"], {
      stdio: "inherit",
    });
  }
  const containers = new Set(
    docker(
      "ps",
      "--filter",
      "label=com.supabase.cli.project=dcrafts",
      "--format",
      "{{.Names}}",
    ).split(/\r?\n/),
  );
  const starting = ["db", "auth", "rest", "storage", "kong"].some(
    (name) => !containers.has("supabase_" + name + "_dcrafts"),
  );
  if (starting) {
    console.log("Starting local D'Crafts services…");
    execSync(
      cli +
        " start -x studio,logflare,vector,imgproxy,edge-runtime,realtime,supavisor,postgres-meta",
      { stdio: ["ignore", "ignore", "inherit"] },
    );
  }
  // Docker can report healthy containers while the Windows port returns an empty response.
  if (!(await waitForGateway(starting ? 12 : 3))) {
    const labels = JSON.parse(
      docker("inspect", gateway, "--format", "{{json .Config.Labels}}"),
    );
    if (labels["com.supabase.cli.project"] !== "dcrafts")
      throw new Error("Unexpected local gateway. Check Docker Desktop.");
    console.log("Recovering the D'Crafts gateway on port 54321…");
    docker("restart", gateway);
    if (!(await waitForGateway(20)))
      throw new Error(
        "Local Supabase is still unavailable. Restart Docker Desktop and run the demo again.",
      );
  }
  const applied = new Set(
    docker(
      "exec",
      database,
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-Atc",
      "select version from supabase_migrations.schema_migrations",
    ).split(/\r?\n/),
  );
  if (
    readdirSync("supabase/migrations").some(
      (file) => file.endsWith(".sql") && !applied.has(file.split("_")[0]),
    )
  ) {
    console.log("Applying pending local migrations…");
    execSync(cli + " migration up --local", { stdio: "inherit" });
  }
}

async function demoRunning() {
  let response;
  try {
    response = await fetch("http://127.0.0.1:3000/shop", {
      signal: AbortSignal.timeout(20000),
      redirect: "manual",
    });
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return false;
    throw new Error(
      "The server on port 3000 is not responding. Close the old demo and try again.",
    );
  }
  const html = await response.text();
  if (
    response.ok &&
    html.includes("Local demo") &&
    html.includes('class="tile"')
  )
    return true;
  throw new Error(
    "Port 3000 is already occupied and the demo catalog did not load. Close the other server and try again.",
  );
}

await ensureLocalStack();
if (!process.argv.includes("--seed-only") && (await demoRunning())) {
  console.log("D'Crafts is already running at http://127.0.0.1:3000/shop");
} else {
  await import("./run.mjs");
}
