import { SITE, addressLine } from "@/lib/site";
import { VERIFICATION_STEPS, REVERIFY_MONTHS } from "@/content/verification";
import { CITIES } from "@/data/places";
import { GUIDES } from "@/content/guides";
import { absoluteUrl } from "@/lib/site";
import { cityPath, guidePath } from "@/lib/urls";
import { reportPath } from "@/lib/price-report";

export const revalidate = 86400;

/** /llms.txt: a plain summary of Therizo for language models (llmstxt.org format). */
export function GET() {
  const lines = [
    `# ${SITE.alternateName}`,
    "",
    `> ${SITE.description}`,
    "",
    `Therizo is operated by ${SITE.legalName}, ${addressLine()}. Phone ${SITE.phone}. Email ${SITE.email}.`,
    "",
    "Key facts:",
    `- Every listing passes ${VERIFICATION_STEPS.length} checks before it is published: ${VERIFICATION_STEPS.map((s) => s.title.toLowerCase()).join("; ")}.`,
    `- Listings are re-verified every ${REVERIFY_MONTHS} months and hidden automatically when verification or the paid listing plan lapses.`,
    "- Buyers and renters never pay Therizo. Listers pay for verification and listing plans. Therizo also buys, renovates and resells properties (Therizo Owned).",
    "- Property purchases are agreed and paid directly between buyer and seller. Therizo never holds purchase money.",
    "- Coverage: Abuja (live), then Lagos and Port Harcourt.",
    "",
    "## Key pages",
    `- [How Therizo verifies properties](${absoluteUrl("/how-we-verify")}): the six checks and what the Verified badge means`,
    `- [Verified properties](${absoluteUrl("/properties")}): all live listings`,
    ...CITIES.map((c) => `- [${c.name}](${absoluteUrl(cityPath(c.slug))}): verified properties in ${c.name}${c.status === "coming-soon" ? " (opening after Abuja)" : ""}`),
    `- [List your property](${absoluteUrl("/list-your-property")}): verification and listing plans`,
    `- [Sell to Therizo](${absoluteUrl("/sell-to-therizo")}): Therizo buys properties directly`,
    `- [Buying from abroad](${absoluteUrl("/diaspora")}): guidance for diaspora buyers`,
    ...CITIES.filter((c) => c.status === "live").map((c) => `- [${c.name} property price report](${absoluteUrl(reportPath(c.slug))}): median asking prices of verified listings by area and bedrooms, with the method and a monthly archive`),
    `- [About](${absoluteUrl("/about")}) · [Contact](${absoluteUrl("/contact")}) · [FAQ](${absoluteUrl("/faq")})`,
    "",
    "## Buyer guides",
    ...GUIDES.map((g) => `- [${g.title}](${absoluteUrl(guidePath(g.slug))}): ${g.description}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
