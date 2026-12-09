import type { DisplayCurrency } from "@/lib/currency";

/** Diaspora country pages (old URLs /diaspora/:country kept). General guidance, not tax or legal advice. */
export interface DiasporaCountry {
  slug: string;
  country: string;
  demonym: string;
  currency: Exclude<DisplayCurrency, "NGN"> | "EUR" | "AED";
  shortAnswer: string;
  points: { title: string; text: string }[];
  timezone: string;
}

const COMMON_POINTS = [
  { title: "Verify before you send money", text: "Every Therizo listing is title-searched and inspected before you see it. Have your own Nigerian lawyer search again before you pay anything." },
  { title: "Choose who acts for you", text: "If you can't travel, donate a power of attorney to someone you trust. Execute it before a notary and have it authenticated as your Nigerian lawyer advises." },
  { title: "Pay traceably", text: "Send money through regulated banks or licensed money transfer services, to the title holder's own account, and keep every confirmation." },
];

export const DIASPORA: DiasporaCountry[] = [
  {
    slug: "uk",
    country: "the United Kingdom",
    demonym: "UK-based",
    currency: "GBP",
    shortAnswer:
      "You can buy property in Nigeria from the UK without travelling for every step. Shortlist verified listings, appoint your own Nigerian lawyer, use a registered power of attorney if you can't travel, inspect by live video, and send money through regulated channels to the title holder's account. Keep records for HMRC reporting.",
    points: [...COMMON_POINTS, { title: "Tax where you live", text: "UK residents usually report overseas rental income. Nigeria and the UK have a double taxation agreement; take advice from a UK tax adviser." }],
    timezone: "Lagos and Abuja are on West Africa Time, the same as UK winter time and one hour ahead in UK summer.",
  },
  {
    slug: "usa",
    country: "the United States",
    demonym: "US-based",
    currency: "USD",
    shortAnswer:
      "From the US, start with verified listings and your own Nigerian lawyer, then use a registered power of attorney if you can't travel. Inspect by live video, pay in stages tied to documents, and wire only to the title holder's account. Keep records for IRS reporting; there is no Nigeria–US double taxation treaty.",
    points: [...COMMON_POINTS, { title: "Tax where you live", text: "US citizens and residents generally report worldwide income. Foreign tax credits may apply for Nigerian tax paid; take advice from a US tax professional." }],
    timezone: "West Africa Time is 5–6 hours ahead of US Eastern and 8–9 hours ahead of Pacific time.",
  },
  {
    slug: "canada",
    country: "Canada",
    demonym: "Canada-based",
    currency: "CAD",
    shortAnswer:
      "Canadians can buy property in Nigeria remotely: shortlist verified listings, appoint your own Nigerian lawyer, use a registered power of attorney if needed, inspect by live video and pay the title holder's account through regulated channels. Keep records for CRA reporting; Canada and Nigeria have a tax treaty.",
    points: [...COMMON_POINTS, { title: "Tax where you live", text: "Canadian residents report worldwide income and may need to declare foreign property above CRA thresholds. Take advice from a Canadian tax adviser." }],
    timezone: "West Africa Time is 5–6 hours ahead of Toronto and 7–8 hours ahead of Calgary.",
  },
  {
    slug: "uae",
    country: "the UAE",
    demonym: "UAE-based",
    currency: "USD",
    shortAnswer:
      "From the UAE, buy Nigerian property the same way as from anywhere abroad: verified listings, your own Nigerian lawyer, a registered power of attorney if you can't travel, live video inspection, and payments through regulated channels to the title holder's account.",
    points: COMMON_POINTS,
    timezone: "The UAE is 3 hours ahead of West Africa Time.",
  },
  {
    slug: "germany",
    country: "Germany",
    demonym: "Germany-based",
    currency: "USD",
    shortAnswer:
      "From Germany, shortlist verified listings, appoint your own Nigerian lawyer, use a registered power of attorney if you can't travel, inspect by live video, and pay the title holder's account through regulated channels. Keep full records for German tax reporting.",
    points: COMMON_POINTS,
    timezone: "Germany is the same as West Africa Time in winter and one hour ahead in summer.",
  },
  {
    slug: "netherlands",
    country: "the Netherlands",
    demonym: "Netherlands-based",
    currency: "USD",
    shortAnswer:
      "From the Netherlands, shortlist verified listings, appoint your own Nigerian lawyer, use a registered power of attorney if you can't travel, inspect by live video, and pay the title holder's account through regulated channels. Keep records for Dutch tax reporting.",
    points: COMMON_POINTS,
    timezone: "The Netherlands is the same as West Africa Time in winter and one hour ahead in summer.",
  },
];

export const getDiaspora = (slug: string) => DIASPORA.find((d) => d.slug === slug);
