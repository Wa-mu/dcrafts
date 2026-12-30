import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { Panel, Field } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { signOut, requestDeletion } from "@/app/auth/actions";
export default async function Account({ searchParams }: PageProps<"/account">) {
  const { client, user } = await requireUser();
  const { data, error } = await client
    .from("account_deletion_requests")
    .select("requested_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Account details unavailable.");
  const membership = await client
    .from("admin_memberships")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  const { status } = await searchParams;
  return (
    <Panel title="Your account">
      <p>Signed in as {user.email}</p>
      <p>
        <Link href="/account/orders">Order history</Link> ·{" "}
        <Link href="/favorites">Favorites</Link>
      </p>
      {membership.data && (
        <Link href="/admin" className="button primary">
          Studio overview
        </Link>
      )}
      <form action={signOut}>
        <SubmitButton pendingLabel="Signing out…" tone="secondary">
          Sign out
        </SubmitButton>
      </form>
      <hr className="my-6" />
      <details open={!!data || status === "confirm"}>
        <summary>Account deletion</summary>
        {data ? (
          <p role="status">Your deletion request is pending review.</p>
        ) : (
          <form action={requestDeletion}>
            <p>Request a review of your account and retained order records.</p>
            {status === "confirm" && (
              <p role="alert">Type DELETE to confirm your request.</p>
            )}
            <Field
              id="confirmation"
              name="confirmation"
              label="Type DELETE to confirm"
              required
              pattern="DELETE"
              autoComplete="off"
            />
            <SubmitButton tone="danger">Request account deletion</SubmitButton>
          </form>
        )}
      </details>
    </Panel>
  );
}
