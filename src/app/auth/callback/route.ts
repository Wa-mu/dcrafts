import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase/server";
import { siteOrigin } from "@/lib/supabase/config";
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const client = await serverClient();
  const jar = await cookies();
  const checkout = jar.get("return-to-checkout")?.value === "1";
  jar.set("return-to-checkout", "", { maxAge: 0, path: "/auth/callback" });
  let destination = checkout
    ? "/login?status=interrupted&next=checkout"
    : "/login?status=interrupted";
  if (code && client) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) destination = checkout ? "/checkout" : "/account";
  }
  return NextResponse.redirect(new URL(destination, siteOrigin()), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
