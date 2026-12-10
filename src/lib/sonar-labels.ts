/** Client-safe labels for the sonar, outreach and inbox screens. */
export const LEAD_STAGE: Record<string, string> = {
  new: "New", reviewing: "Reviewing", contacted: "Contacted", replied: "Replied", consent_sent: "Consent link sent",
  consented: "Consented", moved_to_deals: "Moved to deals", rejected: "Rejected", opted_out: "Opted out",
};
export const OPEN_LEAD_STAGES = ["new", "reviewing", "contacted", "replied", "consent_sent"];
export const OUTREACH_STATUS: Record<string, string> = {
  draft: "Draft", queued: "Queued", sent: "Sent", failed: "Failed", cancelled: "Cancelled", blocked: "Blocked",
};
export const DISTRIBUTOR_LABEL: Record<string, string> = {
  NO_DISTRIBUTOR: "No Nigerian distributor", WEAK: "Weak distributor", HAS_DISTRIBUTOR: "Has a distributor", UNKNOWN: "Not checked",
};
export const INBOX_KIND: Record<string, string> = {
  enquiry: "Enquiries", inspection: "Inspection requests", listing_report: "Reported listings", fraud_report: "Fraud reports",
  contact: "Contact messages", materials: "Materials requests",
};
export const INBOX_STATUS: Record<string, string> = { new: "New", in_progress: "In progress", closed: "Closed" };
export const REPORT_REASON: Record<string, string> = {
  "fake-or-sold": "Fake or already sold", "wrong-details": "Wrong details", "suspicious-lister": "Suspicious lister",
  "asked-for-payment": "Asked for payment", other: "Other",
};
export const scoreTone = (n: number) => (n >= 70 ? "bg-verified-50 text-verified-800 border-verified-100" : n >= 50 ? "bg-stone-100 text-ink-900 border-stone-200" : "bg-white text-ink-700 border-stone-200");
