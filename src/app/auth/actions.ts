"use server";
import { cookies, headers } from "next/headers";
import { localDemo } from "@/lib/demo";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { requireUser, serverClient } from "@/lib/supabase/server";
import { config, siteOrigin } from "@/lib/supabase/config";
export async function demoSignIn(form: FormData) {
  const host = (await headers()).get("host");
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (
    !localDemo() ||
    !secret ||
    !["localhost:3000", "127.0.0.1:3000"].includes(host ?? "")
  ) {
    redirect("/login?status=unavailable");
  }
  const client = await serverClient();
  const staff = form.get("role") === "staff";
  const role = staff ? "staff" : "buyer";
  const local = createClient("http://127.0.0.1:54321", secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const link = await local.auth.admin.generateLink({
    type: "magiclink",
    email: role + "@dcrafts.example.invalid",
  });
  if (link.error || link.data.user.app_metadata.dcrafts_demo !== role)
    redirect("/login?status=retry");
  const session = await client?.auth.verifyOtp({
    type: "email",
    token_hash: link.data.properties.hashed_token,
  });
  if (!session || session.error) redirect("/login?status=retry");
  redirect(
    staff
      ? "/admin/reports"
      : form.get("next") === "checkout"
        ? "/checkout"
        : "/shop",
  );
}
export async function signIn(form: FormData) {
  const checkout = form.get("next") === "checkout";
  const unavailable = checkout
    ? "/login?status=unavailable&next=checkout"
    : "/login?status=unavailable";
  const client = await serverClient();
  if (!client) redirect(unavailable);
  const settings = config();
  if (!settings) redirect(unavailable);
  const providers = await fetch(new URL("/auth/v1/settings", settings.url), {
    headers: { apikey: settings.key },
    cache: "no-store",
  })
    .then(async (response) =>
      response.ok ? (await response.json()).external : null,
    )
    .catch(() => null);
  if (!providers?.google) redirect(unavailable);
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: siteOrigin() + "/auth/callback" },
  });
  if (error || !data.url) redirect(unavailable);
  (await cookies()).set("return-to-checkout", checkout ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    path: "/auth/callback",
    maxAge: 600,
  });
  redirect(data.url);
}
export async function signOut() {
  const { client } = await requireUser();
  const { error } = await client.auth.signOut();
  if (error) throw new Error("Sign out failed. Try again.");
  redirect("/");
}
export async function requestDeletion(form: FormData) {
  const { user, client } = await requireUser();
  if (form.get("confirmation") !== "DELETE")
    redirect("/account?status=confirm");
  const { error } = await client
    .from("account_deletion_requests")
    .insert({ user_id: user.id });
  if (error && error.code !== "23505")
    throw new Error("Your request could not be saved.");
  redirect("/account");
}
