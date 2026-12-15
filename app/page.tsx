import { headers } from "next/headers";
import { redirect } from "next/navigation";

/** Root landing: locale negotiation (proxy normally redirects first). */
export default async function RootPage() {
  const h = await headers();
  const accept = h.get("accept-language") ?? "";
  const locale = accept.toLowerCase().includes("ar") ? "ar" : "en";
  redirect(`/${locale}`);
}
