import "server-only";
import { config } from "@/lib/supabase/config";

export function localDemo() {
  return (
    process.env.DCRAFTS_LOCAL_DEMO === "true" &&
    config()?.url === "http://127.0.0.1:54321" &&
    process.env.NEXT_PUBLIC_SITE_URL === "http://127.0.0.1:3000"
  );
}
