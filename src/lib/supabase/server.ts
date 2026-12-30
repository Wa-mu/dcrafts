import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { config } from "./config";
import type { Database } from "./database.types";
export async function serverClient() {
  // Mark session-backed pages as request-time even on CI builds without credentials.
  const jar = await cookies();
  const settings = config();
  if (!settings) return null;
  return createServerClient<Database>(settings.url, settings.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        // Server components cannot set cookies. The proxy handles refresh for those reads.
        try {
          for (const { name, value, options } of values)
            jar.set(name, value, options);
        } catch (error) {
          if (!(
            error instanceof Error &&
            error.message.includes("Cookies can only be modified")
          ))
            throw error;
        }
      },
    },
  });
}
export async function requireUser(loginPath = "/login") {
  const client = await serverClient();
  if (!client) redirect(loginPath);
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect(loginPath);
  return { client, user };
}
