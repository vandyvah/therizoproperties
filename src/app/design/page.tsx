import { Container } from "@/components/ui/layout";
import { Button } from "@/components/ui/button";
import { Badge, OwnedBadge, SampleTag, VerifiedBadge } from "@/components/ui/badge";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { ListingCard } from "@/components/listing/listing-card";
import { SAMPLE_LISTINGS } from "@/data/sample-listings";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Design system", description: "Therizo design tokens and components.", path: "/design", noindex: true });

// Contrast ratios measured against the background shown (WCAG 2.1).
const COLOURS = [
  { name: "ink-950", hex: "#0a1622", use: "Primary text, dark surfaces", note: "17.6:1 on paper" },
  { name: "ink-700", hex: "#2b455c", use: "Body text (secondary)", note: "9.6:1 on paper" },
  { name: "ink-600", hex: "#4a5b6b", use: "Muted text", note: "6.6:1 on paper" },
  { name: "paper", hex: "#faf8f4", use: "Page background", note: "" },
  { name: "stone-100", hex: "#f3efe7", use: "Alternate sections", note: "" },
  { name: "stone-200", hex: "#e7e1d5", use: "Hairlines", note: "" },
  { name: "verified-700", hex: "#1e5e46", use: "Trust, links, Verified", note: "7.3:1 on white" },
  { name: "verified-50", hex: "#eef5f0", use: "Verified surfaces", note: "" },
  { name: "brass-700", hex: "#7d5c2e", use: "Therizo Owned text", note: "5.8:1 on paper" },
  { name: "brass-500", hex: "#b08a4e", use: "Accent on dark only", note: "6.2:1 on ink-950" },
  { name: "danger-700", hex: "#a3352b", use: "Errors", note: "6.0:1 on white" },
];

export default function DesignPage() {
  const l = SAMPLE_LISTINGS[0]!;
  return (
    <Container className="space-y-20 py-16">
      <header>
        <p className="t-eyebrow text-verified-700">Internal</p>
        <h1 className="t-display-lg mt-3">Therizo design system</h1>
        <p className="t-lead mt-4 max-w-2xl text-ink-600">Instrument Serif for display, Manrope for everything else. Warm paper, deep ink, one trust colour, brass reserved for Therizo Owned.</p>
      </header>

      <section>
        <h2 className="t-display-sm mb-6">Colour</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLOURS.map((c) => (
            <li key={c.name} className="overflow-hidden rounded-[var(--radius-card)] ring-1 ring-stone-200">
              <div className="h-20" style={{ background: c.hex }} />
              <div className="bg-white p-4 text-sm">
                <p className="font-semibold">{c.name} <span className="font-normal text-ink-600">{c.hex}</span></p>
                <p className="text-ink-600">{c.use}</p>
                {c.note && <p className="mt-1 text-xs text-verified-700">AA · {c.note}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-5">
        <h2 className="t-display-sm mb-6">Type</h2>
        <p className="t-display-xl">Display XL</p>
        <p className="t-display-lg">Display large</p>
        <p className="t-display-md">Display medium</p>
        <p className="t-display-sm">Display small</p>
        <p className="t-eyebrow text-verified-700">Eyebrow label</p>
        <p className="t-lead max-w-2xl text-ink-600">Lead paragraph. Used under page titles to set context in one or two sentences.</p>
        <p className="max-w-2xl text-[0.9375rem] leading-relaxed">Body text at 15–17px with relaxed line height for slow reading on small screens.</p>
      </section>

      <section>
        <h2 className="t-display-sm mb-6">Buttons and badges</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="verified">Verified action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <VerifiedBadge />
          <VerifiedBadge size="sm" />
          <OwnedBadge />
          <SampleTag />
          <Badge>Neutral</Badge>
          <Badge tone="outline">Outline</Badge>
        </div>
      </section>

      <section className="max-w-xl">
        <h2 className="t-display-sm mb-6">Inputs</h2>
        <div className="space-y-4">
          <Field label="Name" htmlFor="d-name" hint="Hint text sits below the field."><Input id="d-name" placeholder="Placeholder" /></Field>
          <Field label="Email" htmlFor="d-email" error="Enter a valid email address"><Input id="d-email" aria-invalid defaultValue="not-an-email" /></Field>
          <Field label="City" htmlFor="d-city"><Select id="d-city"><option>Abuja</option></Select></Field>
          <Field label="Message" htmlFor="d-msg" optional><Textarea id="d-msg" /></Field>
          <Checkbox label="Checkbox with a longer label that wraps onto a second line on narrow screens." />
        </div>
      </section>

      <section className="max-w-sm">
        <h2 className="t-display-sm mb-6">Listing card</h2>
        <ListingCard l={l} />
      </section>
    </Container>
  );
}
