/** The verification standard. Shown on the home page, How We Verify, llms.txt and every report. */
export const VERIFICATION_STEPS = [
  {
    key: "title",
    title: "Title document",
    short: "We sight the original title and record its type and reference.",
    detail:
      "We sight the original title document: Certificate of Occupancy, Governor's Consent (or Minister's Consent in the FCT), Right of Occupancy or a registered Deed of Assignment. We record the document type and its reference number. Photocopies and scans alone are never accepted.",
  },
  {
    key: "registry",
    title: "Land registry search",
    short: "Staff search AGIS or the state registry to confirm plot, file and holder.",
    detail:
      "A Therizo staff member searches the official registry: AGIS (Abuja Geographic Information Systems) for the FCT, or the state land registry elsewhere. The search must match the plot number, file number and current holder named on the title.",
  },
  {
    key: "survey",
    title: "Survey plan check",
    short: "Coordinates checked against the registry and the ground.",
    detail:
      "We check the survey plan's coordinates against the registry and against the site itself, and confirm the land is not inside a government acquisition, road reserve or right of way.",
  },
  {
    key: "identity",
    title: "Lister identity match",
    short: "The lister's ID and authority to sell must match the title holder.",
    detail:
      "The person listing must be the title holder or hold a written, verifiable mandate from them. We match government ID to the title and, for agents, record their registration where one applies (for example LASRERA in Lagos).",
  },
  {
    key: "inspection",
    title: "Physical inspection",
    short: "A Therizo inspector visits, photographs and confirms the property.",
    detail:
      "A Therizo inspector visits the property, photographs it and confirms it exists, matches the listing and is in the condition described. For land, the inspector locates the beacons and walks the boundary.",
  },
  {
    key: "encumbrance",
    title: "Encumbrance and dispute check",
    short: "We look for mortgages, caveats, court cases and family claims.",
    detail:
      "We check for registered mortgages, caveats, pending court cases and family or community claims on the land. Anything we find is either resolved before listing or disclosed on the verification report.",
  },
] as const;

export const REVERIFY_MONTHS = 6;
