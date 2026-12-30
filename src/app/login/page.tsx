import Link from "next/link";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { demoSignIn, signIn } from "@/app/auth/actions";
import { localDemo } from "@/lib/demo";
export default async function Login({ searchParams }: PageProps<"/login">) {
  const { status, next } = await searchParams;
  const checkout = next === "checkout";
  if (localDemo())
    return (
      <Panel title="Try the local shop">
        <p>
          Use the sample accounts to test orders and finances. Use only
          fictional details and test images.
        </p>
        {status && (
          <p role="alert">
            Demo sign-in failed. Restart the local demo and try again.
          </p>
        )}
        <form action={demoSignIn}>
          <input
            type="hidden"
            name="next"
            value={checkout ? "checkout" : "shop"}
          />
          <SubmitButton name="role" value="staff">
            Open staff finance
          </SubmitButton>
          <SubmitButton name="role" value="buyer" tone="secondary">
            {checkout ? "Check out as a shopper" : "Shop as a customer"}
          </SubmitButton>
        </form>
        <Link href="/shop">Browse as a guest</Link>
      </Panel>
    );
  return (
    <Panel title={checkout ? "Sign in to check out" : "Your account"}>
      <p>
        {checkout
          ? "Your cart will be here when you return."
          : "Continue with Google to sign in or create an account."}
      </p>
      {status && (
        <p role="alert">
          {status === "unavailable"
            ? "Google sign-in is unavailable. Please try again later."
            : "Sign-in was interrupted. Please try again."}
        </p>
      )}
      <form action={signIn}>
        <input
          type="hidden"
          name="next"
          value={checkout ? "checkout" : "account"}
        />
        <SubmitButton pendingLabel="Opening Google…">
          Continue with Google
        </SubmitButton>
      </form>
      <div className="actions">
        <Link href={checkout ? "/cart" : "/shop"}>
          {checkout ? "Return to cart" : "Browse flowers"}
        </Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </div>
    </Panel>
  );
}
