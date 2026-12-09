/**
 * Buyer guides, written for answer engines: each opens with a direct 40–60
 * word answer, then detail. FAQs feed FAQPage schema; steps feed HowTo.
 * General information, not legal advice — every guide says so.
 */
export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
  ordered?: boolean;
}

export interface Guide {
  slug: string;
  title: string; // the question
  metaTitle: string;
  description: string;
  category: "Title & verification" | "Buying" | "Diaspora" | "Safety" | "Investing";
  shortAnswer: string; // 40–60 words
  definition?: { term: string; text: string };
  steps?: { name: string; text: string }[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  author: string;
  published: string;
  updated: string;
  readingMinutes: number;
  related: string[];
}

const AUTHOR = "Therizo Verification Team";

export const GUIDES: Guide[] = [
  {
    slug: "title-verification",
    title: "How do I verify a property title in Nigeria?",
    metaTitle: "How to verify a property title in Nigeria (step by step)",
    description: "The six checks that confirm a Nigerian property title is real, current and free of disputes before you pay anything.",
    category: "Title & verification",
    shortAnswer:
      "Sight the original title document, then search it at the official land registry (AGIS in Abuja, the state land registry elsewhere) to confirm the plot, file number and current holder. Check the survey plan for government acquisition, match the seller's identity to the title, inspect the property in person and search for mortgages, caveats and court cases.",
    steps: [
      { name: "Sight the original title", text: "Ask for the original C of O, Governor's or Minister's Consent, R of O or registered Deed of Assignment and record its reference number." },
      { name: "Search the land registry", text: "Search the title at AGIS (FCT) or the state land registry to confirm the plot, file number and current holder." },
      { name: "Check the survey plan", text: "Have a registered surveyor chart the coordinates to confirm the land is not under government acquisition or a road reserve." },
      { name: "Match the seller's identity", text: "Confirm the seller is the registered holder, or holds a valid, registered power of attorney from them." },
      { name: "Inspect the property", text: "Visit the site, find the beacons for land, and confirm the property matches what you were shown." },
      { name: "Search for encumbrances", text: "Check for registered mortgages, caveats, court cases and family or community claims." },
    ],
    sections: [
      {
        heading: "Why the registry search matters most",
        paragraphs: [
          "A title document on its own proves very little: forged Certificates of Occupancy are common and look convincing. The registry is the record that counts. A search confirms the document exists, that it relates to the plot you are buying, and who the government recognises as the current holder.",
          "In Abuja, title records sit with AGIS (Abuja Geographic Information Systems). In Lagos, searches are made at the Lagos State Land Registry, and in Rivers State at the Ministry of Lands and Survey. Registries usually need the title holder's written authorisation before releasing a search, which is itself a useful test: a genuine seller can provide it.",
        ],
      },
      {
        heading: "What a clean result looks like",
        list: [
          "The holder's name on the registry matches the seller (or the person who gave the seller a registered power of attorney).",
          "The plot number, file number and size on the registry match the title document and the survey plan.",
          "No mortgage, caveat or pending transaction is registered against the title.",
          "The survey coordinates fall outside any government acquisition, road reserve or right of way.",
          "The land on the ground matches the survey: beacons are present and the boundaries agree.",
        ],
      },
      {
        heading: "What Therizo checks on every listing",
        paragraphs: [
          "Every listing on Therizo goes through these six checks before it is published, and the result is shown as a verification report on the listing page: what was checked, the role of the person who checked it and the date. Private documents are never shown publicly. Listings are re-verified every six months.",
          "A Therizo verification reduces risk but does not replace your own lawyer. Before you pay, instruct a lawyer to carry out their own searches and prepare the transfer documents.",
        ],
      },
    ],
    faqs: [
      { q: "Can I verify a C of O online?", a: "Partly. Some registries, including AGIS and Lagos, offer online services, but a full search still usually needs the holder's authorisation and is completed by the registry. Treat an online result as a first check, not a final one." },
      { q: "How long does a land search take?", a: "It varies by registry and workload, from a few days to several weeks. Build the time into your purchase plan instead of paying a deposit to 'hold' a property before the search is back." },
      { q: "Is a survey plan proof of ownership?", a: "No. A survey plan shows where land is and how big it is. Ownership is shown by the title, confirmed by the registry." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 6,
    related: ["verify-land-in-abuja", "title-types-explained", "avoid-property-scams"],
  },
  {
    slug: "verify-land-in-abuja",
    title: "How do I verify land in Abuja?",
    metaTitle: "How to verify land in Abuja: the AGIS search explained",
    description: "How an AGIS search works, what documents to ask for, and the Abuja-specific traps to check before buying land in the FCT.",
    category: "Title & verification",
    shortAnswer:
      "Search the plot at AGIS (Abuja Geographic Information Systems), which holds title records for the Federal Capital Territory. Ask the seller for the C of O or R of O, the plot and file numbers and a written authorisation to search. The search should confirm the plot, its size, land use and current holder, and show any registered encumbrance.",
    definition: { term: "AGIS", text: "Abuja Geographic Information Systems: the FCT Administration agency that keeps the land register and processes searches, titles and consents for land in the Federal Capital Territory." },
    sections: [
      {
        heading: "How land is held in the FCT",
        paragraphs: [
          "Land in the Federal Capital Territory is allocated by the FCT Administration and held under a statutory right of occupancy. The holder receives an R of O (the offer of grant) and, after paying the required fees, a Certificate of Occupancy. Selling an FCT title needs the Minister's consent, the FCT equivalent of Governor's Consent in the states.",
          "Many plots changed their file numbers when AGIS recertified older titles, so make sure the documents you are shown carry the current file number.",
        ],
      },
      {
        heading: "Documents to ask the seller for",
        list: [
          "Certificate of Occupancy or R of O, with the plot and file number",
          "Approved survey plan (the TDP or site plan)",
          "Evidence of recertification where the title is older",
          "Building approval, for a house",
          "A written authorisation for you or your lawyer to search the title at AGIS",
          "Government ID matching the name on the title",
        ],
      },
      {
        heading: "Abuja-specific traps",
        list: [
          "Double allocation: two people holding papers for the same plot. The AGIS record decides.",
          "Revoked plots: allocations revoked for non-development can still be offered for sale.",
          "Area council land: plots allocated by an area council rather than the FCT Administration carry different risks and should be checked carefully.",
          "Estate land: in developer estates, check the developer's title over the whole estate as well as your unit's sub-allocation.",
        ],
      },
    ],
    faqs: [
      { q: "What is the difference between an R of O and a C of O in Abuja?", a: "The R of O is the offer of a statutory right of occupancy. The C of O is issued once the holder accepts and pays the required fees. Both are recorded at AGIS; a C of O is the stronger document." },
      { q: "Do I need Minister's consent to buy land in Abuja?", a: "Yes. Transferring a statutory right of occupancy in the FCT needs the Minister's consent. Your lawyer applies after the Deed of Assignment is signed." },
      { q: "Can I search a plot without the owner's permission?", a: "AGIS normally needs the holder's written authorisation. A genuine seller can provide one; be cautious of a seller who refuses." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 5,
    related: ["title-verification", "title-types-explained", "abuja-diaspora-starter-kit"],
  },
  {
    slug: "title-types-explained",
    title: "What is the difference between a C of O, Governor's Consent and an R of O?",
    metaTitle: "C of O vs Governor's Consent vs R of O: Nigerian title types explained",
    description: "Plain-English definitions of the Nigerian property titles you will meet, and which ones a buyer should insist on.",
    category: "Title & verification",
    shortAnswer:
      "A Certificate of Occupancy (C of O) is the government's grant of a statutory right to occupy land, usually for 99 years. Governor's Consent is the approval needed to transfer land that already has a C of O. A Right of Occupancy (R of O) is the earlier grant that precedes a C of O.",
    sections: [
      {
        heading: "The titles, one by one",
        list: [
          "Certificate of Occupancy (C of O): issued by the state governor (or the FCT Minister) under the Land Use Act 1978. Shows the holder has a statutory right of occupancy, usually for 99 years.",
          "Governor's Consent: the governor's approval of a transfer of land that already has a C of O. In the FCT it is called Minister's Consent. A buyer of a C of O property ends up holding the original C of O plus a consent in their name.",
          "Right of Occupancy (R of O): the grant or offer of a right of occupancy. In Abuja it precedes the C of O. A customary right of occupancy can also be granted by a local government for rural land.",
          "Deed of Assignment: the contract that transfers the seller's interest to the buyer. It must get consent and be registered to protect the buyer fully.",
          "Excision and Gazette (mainly Lagos): land released from government acquisition back to a community, published in the official gazette. It allows family land to be sold, after which the buyer regularises the title.",
        ],
      },
      {
        heading: "Which title should a buyer insist on?",
        paragraphs: [
          "For an existing house or plot, the safest position is a C of O in the seller's name, a registry search that confirms it, and a Deed of Assignment that you will take through consent and registration. For estates on family land, insist on proof of excision and gazette, and a plan for regularising your own title.",
        ],
      },
    ],
    faqs: [
      { q: "Is Governor's Consent better than a C of O?", a: "They do different jobs. The C of O is the original grant; Governor's Consent approves a later transfer of it. A buyer of a C of O property should end up with a consent in their own name." },
      { q: "How long does a C of O last?", a: "A statutory right of occupancy is usually granted for 99 years, subject to its terms and the Land Use Act." },
      { q: "Can I buy land with only a survey plan?", a: "A survey plan alone is not a title. It is common on family land, but the risk is higher and you need a clear plan to obtain title." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 5,
    related: ["governors-consent-process", "title-verification", "verify-land-in-abuja"],
  },
  {
    slug: "governors-consent-process",
    title: "How does the Governor's Consent process work?",
    metaTitle: "Governor's Consent in Nigeria: the process, documents and timeline",
    description: "What Governor's Consent is, when you need it, the documents involved and how long it typically takes.",
    category: "Title & verification",
    shortAnswer:
      "After buyer and seller sign a Deed of Assignment, the buyer's lawyer applies to the state land bureau for the governor's consent to the transfer, paying the assessed consent fees and charges. Once approved, the deed is stamped and registered at the land registry, putting the title on record in the buyer's name.",
    steps: [
      { name: "Search and agree", text: "Complete the title search and agree the price and terms with the seller." },
      { name: "Sign the Deed of Assignment", text: "Both parties sign the deed prepared by the buyer's lawyer." },
      { name: "Apply for consent", text: "Submit the application with the deed, title documents, survey plan, tax clearance and IDs to the land bureau (in the FCT, to AGIS for Minister's consent)." },
      { name: "Pay the assessed charges", text: "Pay the consent fee, stamp duty and registration fees as assessed by the state." },
      { name: "Register the deed", text: "Once consent is granted, the deed is stamped and registered at the land registry." },
    ],
    sections: [
      {
        heading: "Why consent matters",
        paragraphs: [
          "Section 22 of the Land Use Act 1978 says the holder of a statutory right of occupancy cannot transfer it without the governor's consent. A transfer without consent leaves the buyer exposed: the seller is still the holder on record.",
        ],
      },
      {
        heading: "Documents usually required",
        list: [
          "Executed Deed of Assignment",
          "The seller's title (C of O or previous consent)",
          "Survey plan",
          "Tax clearance for buyer and seller, or as the state requires",
          "Passport photographs and identification",
          "Completed application forms and evidence of payment",
        ],
      },
      {
        heading: "Costs and timing",
        paragraphs: [
          "Charges are assessed by each state and change over time, so get a current assessment rather than relying on a percentage quoted online. Timelines range from weeks to several months depending on the state and the completeness of the file.",
        ],
      },
    ],
    faqs: [
      { q: "Who pays for Governor's Consent?", a: "Usually the buyer, though the parties can agree otherwise in the contract." },
      { q: "Can I move into the property before consent is granted?", a: "Many buyers do, but until consent and registration are complete the seller remains the holder on record. Your lawyer should hold the original title documents in the meantime." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 4,
    related: ["title-types-explained", "buyer-guide"],
  },
  {
    slug: "buyer-guide",
    title: "How do I buy property in Nigeria, step by step?",
    metaTitle: "How to buy property in Nigeria: a step-by-step buyer guide",
    description: "From budget to registered title: the nine steps of buying a house or land in Nigeria safely.",
    category: "Buying",
    shortAnswer:
      "Set your budget including 10–15% for legal, agency and title costs. Shortlist verified properties, inspect them, and instruct your own lawyer to search the title. Negotiate, sign a contract of sale, pay in stages to the title holder's account, then sign the Deed of Assignment and complete consent and registration.",
    steps: [
      { name: "Set your budget", text: "Allow for the price plus legal fees, agency fees, consent and registration charges and any renovation." },
      { name: "Shortlist verified listings", text: "Start with properties whose title has already been checked." },
      { name: "Inspect", text: "Visit in person or send someone you trust, and check access, drainage and neighbours." },
      { name: "Instruct a lawyer", text: "Your own lawyer, not the seller's, should search the title and draft documents." },
      { name: "Negotiate and agree terms", text: "Agree the price, what is included, and a payment schedule." },
      { name: "Sign a contract of sale", text: "Set out the price, deposit, timing and what happens if the title search fails." },
      { name: "Pay securely", text: "Pay by bank transfer to the title holder's account, against receipts." },
      { name: "Sign the Deed of Assignment", text: "Execute the deed and collect the original title documents." },
      { name: "Complete consent and registration", text: "Your lawyer applies for consent and registers the deed in your name." },
    ],
    sections: [
      {
        heading: "Costs to budget for",
        list: [
          "Legal fees: commonly a percentage of the price; agree it in writing.",
          "Agency fees, if an agent is involved.",
          "Consent, stamp duty and registration charges, assessed by the state.",
          "Survey charting, if a new survey is needed.",
          "Renovation and furnishing, for older or distressed properties.",
        ],
      },
      {
        heading: "Never do these",
        list: [
          "Pay a deposit before the title search comes back.",
          "Pay into an agent's personal account instead of the seller's.",
          "Buy from photos alone, without an inspection.",
          "Rely only on the seller's lawyer.",
        ],
      },
    ],
    faqs: [
      { q: "How much are legal fees when buying property in Nigeria?", a: "They vary by lawyer and transaction size. Agree the fee and what it covers in a written engagement letter before work starts." },
      { q: "Do I pay Therizo when I buy a property?", a: "No. Buyers don't pay Therizo. Listers pay for verification and listing, and purchases are agreed and paid between buyer and seller." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 6,
    related: ["title-verification", "avoid-property-scams", "abuja-diaspora-starter-kit"],
  },
  {
    slug: "abuja-diaspora-starter-kit",
    title: "How can I buy property in Abuja from abroad safely?",
    metaTitle: "Buying property in Abuja from the UK, US or Canada: diaspora starter kit",
    description: "How diaspora buyers can shortlist, verify, pay for and take title to an Abuja property without flying home for every step.",
    category: "Diaspora",
    shortAnswer:
      "Shortlist verified listings, then appoint your own Nigerian lawyer and, if you can't travel, a trusted representative under a registered power of attorney. Have the title searched at AGIS, get an independent video inspection, pay only by traceable bank transfer to the title holder's account and keep every receipt for consent, registration and tax.",
    steps: [
      { name: "Shortlist verified listings", text: "Filter for verified properties in the areas you want." },
      { name: "Appoint your own lawyer", text: "Choose a Nigerian lawyer independent of the seller." },
      { name: "Decide who acts for you", text: "If you can't travel, donate a power of attorney to someone you trust, executed before a notary and authenticated as your lawyer advises." },
      { name: "Search and inspect", text: "Have the title searched at AGIS and get an independent, live video inspection." },
      { name: "Pay traceably", text: "Send money through regulated channels to the title holder's account; keep all records." },
      { name: "Take title", text: "Sign the Deed of Assignment and complete Minister's consent and registration in your name." },
    ],
    sections: [
      {
        heading: "Why Abuja is a good first market for diaspora buyers",
        paragraphs: [
          "Because FCT land records are centralised at AGIS, a title search is more systematic than in many states. Abuja also has a planned layout, which makes it easier to judge an area from a distance.",
        ],
      },
      {
        heading: "Paying from abroad",
        list: [
          "Use regulated banks and money transfer services and keep the confirmations.",
          "Pay the title holder's account, never an agent's personal account.",
          "Tie each payment to a document: deposit against the contract, balance against the signed deed and original title.",
          "Keep records for tax reporting where you live; tax rules differ by country, so take advice.",
        ],
      },
      {
        heading: "Common diaspora traps",
        list: [
          "Relatives or friends buying 'on your behalf' with no written mandate.",
          "Off-plan estates sold abroad at roadshows without verified land title.",
          "Video tours that are pre-recorded or of a different property.",
          "Pressure to pay quickly because 'another buyer is waiting'.",
        ],
      },
    ],
    faqs: [
      { q: "Can a foreigner or diaspora Nigerian own property in Nigeria?", a: "Nigerian citizens abroad can hold property like any Nigerian. Foreign nationals face additional consent requirements, so take legal advice." },
      { q: "Do I need to travel to Nigeria to buy?", a: "Not necessarily. With your own lawyer, a registered power of attorney and verified listings, many steps can be done remotely." },
      { q: "Can I see prices in pounds or dollars?", a: "Yes. Therizo shows naira prices and an indicative USD, GBP or CAD figure at an admin-set rate. The agreed price is always in naira unless buyer and seller agree otherwise." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 6,
    related: ["verify-land-in-abuja", "avoid-property-scams", "buyer-guide"],
  },
  {
    slug: "avoid-property-scams",
    title: "How do I avoid property scams in Nigeria?",
    metaTitle: "How to avoid property scams in Nigeria: 10 warning signs",
    description: "The most common Nigerian property scams and the checks that stop them.",
    category: "Safety",
    shortAnswer:
      "Never pay before an independent registry search confirms the seller is the title holder. Inspect in person or by live video, pay only into the title holder's bank account against receipts, use your own lawyer, and walk away from pressure to pay quickly, inspection fees for listings you can't verify, or prices far below the area.",
    sections: [
      {
        heading: "Ten warning signs",
        ordered: true,
        list: [
          "The seller pushes for a deposit before you can search the title.",
          "You are asked to pay into a personal account that isn't the title holder's.",
          "The price is far below similar properties in the area, with an urgent story.",
          "The 'owner' can't produce original documents or ID matching the title.",
          "You are charged an inspection fee for a listing that can't be verified.",
          "Only photos or a pre-recorded video are offered; no live viewing.",
          "The land has no beacons, or the beacons don't match the survey plan.",
          "Community or family members dispute the sale on site.",
          "An off-plan developer can't show title to the estate land or a building approval.",
          "The seller insists on using their own lawyer for both sides.",
        ],
      },
      {
        heading: "How Therizo helps",
        paragraphs: [
          "Every Therizo listing passes a six-point check before it goes live, and you can report any listing you think is wrong. If you have been targeted by a property scam, report it on our fraud page so we can warn others.",
        ],
      },
    ],
    faqs: [
      { q: "Is it normal to pay an inspection fee in Nigeria?", a: "Some agents charge one, but it is also a common scam on unverifiable listings. Therizo listings never require a fee to view." },
      { q: "What should I do if I've been scammed?", a: "Report it to the police and your bank immediately, keep all evidence, and tell us through the report-fraud page." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 4,
    related: ["title-verification", "buyer-guide"],
  },
  {
    slug: "distressed-property-buying",
    title: "How do I buy distressed property in Nigeria safely?",
    metaTitle: "Buying distressed property in Nigeria: AMCON, bank and urgent sales",
    description: "Where distressed property comes from in Nigeria, the extra risks, and the checks to make before buying below market.",
    category: "Investing",
    shortAnswer:
      "Distressed property, such as urgent sales, bank or AMCON disposals and court-ordered sales, can sell below market but carries extra risk. Confirm who has authority to sell, search the title for mortgages and court orders, check for occupants and unpaid charges, inspect for repairs, and budget for legal fees and renovation before you make an offer.",
    sections: [
      {
        heading: "Where distressed property comes from",
        list: [
          "Owners who need to sell quickly: relocation, debt, inheritance or repairs they can't fund.",
          "Banks and mortgage lenders selling repossessed property.",
          "AMCON (Asset Management Corporation of Nigeria) disposals of assets taken over from bad loans.",
          "Court-ordered and receivership sales.",
        ],
      },
      {
        heading: "Extra checks for distressed sales",
        list: [
          "Authority to sell: a receiver, bank or executor must show their appointment and power to sell.",
          "Encumbrances: confirm the mortgage will be discharged at completion.",
          "Occupants: find out who lives there and how vacant possession will be given.",
          "Arrears: estate charges, ground rent and utility debts can follow the property.",
          "Condition: get a builder's estimate before you fix your offer.",
        ],
      },
      {
        heading: "Selling a distressed property to Therizo",
        paragraphs: [
          "Therizo buys some properties directly, renovates them and resells them as Therizo Owned, verified like every other listing. If you need to sell quickly, you can submit your property through Sell to Therizo.",
        ],
      },
    ],
    faqs: [
      { q: "Are AMCON properties a good deal?", a: "They can be, but sales are usually 'as is'. Budget for repairs and check occupancy and title carefully." },
      { q: "How fast can Therizo buy my property?", a: "It depends on the title and inspection. We review every submission and tell you whether we can make an offer and the likely timeline." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 5,
    related: ["avoid-property-scams", "buyer-guide"],
  },
  {
    slug: "roi-methodology",
    title: "How do you calculate rental yield and ROI on Nigerian property?",
    metaTitle: "How to calculate rental yield and ROI on Nigerian property",
    description: "The formulas behind gross yield, net yield and payback period, with the assumptions that matter in Nigeria.",
    category: "Investing",
    shortAnswer:
      "Gross rental yield is annual rent divided by the total purchase cost. Net yield subtracts annual running costs such as service charge, maintenance, agency fees, insurance and voids before dividing. Payback is total cost divided by annual net income. In Nigeria, include title and legal costs in the purchase cost and allow for longer voids.",
    sections: [
      {
        heading: "The formulas",
        list: [
          "Total cost = price + legal fees + agency fees + consent and registration + renovation.",
          "Gross yield = annual rent ÷ total cost.",
          "Net income = annual rent − (service charge + maintenance + management + insurance + void allowance).",
          "Net yield = net income ÷ total cost.",
          "Payback period (years) = total cost ÷ net income.",
        ],
      },
      {
        heading: "Assumptions that matter in Nigeria",
        list: [
          "Rent is often paid a year or more in advance, which helps cash flow but makes voids lumpy.",
          "Power and water costs can sit with the landlord in serviced apartments.",
          "Inflation and currency movements change real returns for diaspora investors.",
        ],
      },
    ],
    faqs: [
      { q: "What is a good rental yield in Abuja?", a: "It depends on area and property type. Use our calculator with real rents for the area rather than a headline figure." },
    ],
    author: AUTHOR,
    published: "2026-12-01",
    updated: "2026-12-09",
    readingMinutes: 4,
    related: ["buyer-guide", "distressed-property-buying"],
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
