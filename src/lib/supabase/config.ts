export function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}
export function siteOrigin() {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3000")
    .origin;
}
