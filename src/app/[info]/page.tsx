import { notFound } from "next/navigation";
import { publicSettings } from "@/lib/store";
import { InstagramLink, Panel } from "@/components/ui";
export default async function Info({ params }: PageProps<"/[info]">) {
  const { info } = await params;
  const basic: Record<string, [string, string]> = {
    about: [
      "About D’Crafts",
      "D’Crafts makes chenille flowers and bouquets in the Philippines.",
    ],
    contact: [
      "Contact the studio",
      "Message us on Instagram about custom bouquets, availability or an existing order.",
    ],
    faq: [
      "Shopping questions",
      "Browse flowers as a guest. Sign in to place an order and view its progress in your account.",
    ],
    install: [
      "Install D’Crafts",
      "On Android, use Install app in your browser menu. On iPhone, open Safari, tap Share, then Add to Home Screen. Reconnect to place orders or use the counter.",
    ],
  };
  const policy: Record<string, [string, string]> = {
    privacy: ["Privacy policy", "privacy"],
    terms: ["Terms", "terms"],
    "refund-policy": ["Refund policy", "refund_policy"],
  };
  if (!Object.hasOwn(basic, info) && !Object.hasOwn(policy, info)) notFound();
  const [title, body] = basic[info] || policy[info];
  const text = basic[info] ? body : (await publicSettings())[body];
  return (
    <Panel title={title}>
      <p>
        {typeof text === "string" && text
          ? text
          : "The studio has yet to publish this policy."}
      </p>
      {info === "contact" && <InstagramLink className="button primary" />}
    </Panel>
  );
}
