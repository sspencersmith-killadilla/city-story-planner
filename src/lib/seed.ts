import type { DepartmentId } from "@/city.config";
import { appendArchive, condenseSms } from "./civic-logic";
import type {
  Alert, ArchiveEntry, ArchiveKind, AuditEntry, BrandAsset, Campaign, CivicEvent, FeedbackResponse,
  HoldingStatement, MarketingPlan, MediaContact, Post, PressInquiry, StaffUser, Subscriber,
} from "./types";

export const staff: StaffUser[] = [
  { id: "u-drafter", name: "Maya Chen (Parks Drafter)", role: "drafter", department: "parks" },
  { id: "u-reviewer", name: "Jordan Ellis (PIO Reviewer)", role: "reviewer", department: "communications" },
  { id: "u-publisher", name: "Priya Raman (Publisher)", role: "publisher", department: "communications" },
];

function mkPost(p: Partial<Post> & Pick<Post, "id" | "slug" | "title" | "summary" | "body" | "department">): Post {
  return {
    heroImage: "", heroAlt: "", audiences: ["residents"], publishedAt: null, updatedAt: "2026-12-01T15:00:00Z",
    status: "published", authorId: "u-publisher", attachments: [],
    sms: condenseSms(p.title, p.summary, `oakridge.example.gov/n/${p.slug}`.slice(0, 40)),
    emailSubject: p.title,
    social: { x: `${p.title} ${p.summary}`.slice(0, 270), facebook: `${p.title}\n\n${p.summary}`, instagram: `${p.summary} Link in bio.`, nextdoor: `${p.title}: ${p.summary}` },
    segments: { neighborhoods: [], topics: [p.department] }, translations: {}, versions: [],
    ...p,
  };
}

export const seedPosts: Post[] = [
  mkPost({
    id: "p-road", slug: "elm-street-closure", title: "Elm Street closed for water main repair",
    summary: "Elm Street between 3rd and 6th Avenue is closed to all traffic through December 10. Use Oak Avenue as a detour.",
    body: "Crews are replacing a broken water main under Elm Street.\n\nThe street is closed between 3rd and 6th Avenue. Homes and shops stay open. Sidewalks stay open.\n\nUse Oak Avenue to get around the work zone. Buses on Route 4 will also use Oak Avenue.\n\nQuestions? Call Public Works at (555) 010-2400 or see the map at https://oakridge.example.gov/maps/elm.",
    heroImage: "/images/road-closure.jpg", heroAlt: "Orange barricades and a detour sign blocking a downtown street",
    department: "public-works", audiences: ["residents", "businesses"], publishedAt: "2026-12-01T14:00:00Z",
    segments: { neighborhoods: ["Downtown", "Riverside"], topics: ["public-works"] },
    translations: { es: { title: "Calle Elm cerrada por reparación de tubería de agua", summary: "La calle Elm entre la 3.ª y la 6.ª avenida está cerrada hasta el 10 de diciembre. Use la avenida Oak como desvío.", body: "Los equipos están reemplazando una tubería de agua rota debajo de la calle Elm.\n\nLas casas y tiendas siguen abiertas. Use la avenida Oak para rodear la zona de trabajo.", reviewed: true, reviewedBy: "Lucía Morales" } },
    attachments: [{ name: "Detour description (text)", url: "/files/elm-detour.txt" }],
  }),
  mkPost({
    id: "p-fest", slug: "summer-festival-2027-announced", title: "Oakridge Summer Festival returns June 2027",
    summary: "Three weekends of free concerts, food trucks, and family fun in Riverside Park. Vendor applications are open now.",
    body: "The Oakridge Summer Festival is back for its 25th year.\n\nJoin us in Riverside Park for free concerts every Friday and Saturday night in June. Kids can enjoy games, crafts, and a splash zone.\n\nLocal food trucks and makers can apply for a vendor spot until February 15. See https://oakridge.example.gov/campaigns/summer-concert-series for details.",
    heroImage: "/images/summer-festival.jpg", heroAlt: "Families on a park lawn at sunset in front of a lit bandshell stage",
    department: "parks", audiences: ["residents", "visitors", "businesses"], publishedAt: "2026-11-24T16:00:00Z",
    campaignSlug: "summer-concert-series", tacticId: "t-1",
  }),
  mkPost({
    id: "p-budget", slug: "budget-town-hall", title: "Share your ideas at the 2027 budget town hall",
    summary: "City Council hosts a public town hall on the proposed 2027 budget on December 10 at 6 p.m. at City Hall.",
    body: "How should Oakridge spend its money next year? City Council wants to hear from you.\n\nThe town hall is on Thursday, December 10, at 6 p.m. in the Council Chamber at City Hall. You can also watch live online.\n\nCan't make it? Take the short budget survey at https://oakridge.example.gov/campaigns/budget-2026.",
    heroImage: "/images/town-hall.jpg", heroAlt: "Residents seated in a council chamber listening to a speaker at a podium",
    department: "council", audiences: ["residents", "businesses"], publishedAt: "2026-11-30T15:00:00Z", campaignSlug: "budget-2026",
    translations: { es: { title: "Comparta sus ideas en la reunión pública sobre el presupuesto 2027", summary: "El Concejo Municipal celebra una reunión pública sobre el presupuesto el 10 de diciembre a las 6 p.m. en el Ayuntamiento.", body: "¿Cómo debe gastar Oakridge su dinero el próximo año? El Concejo quiere escucharle.", reviewed: true, reviewedBy: "Lucía Morales" } },
  }),
  mkPost({
    id: "p-shop", slug: "shop-local-grants", title: "New grants help downtown shops upgrade storefronts",
    summary: "Small businesses can apply for up to $5,000 to improve signs, lighting, and accessibility.",
    body: "The Storefront Boost program helps local shops look their best.\n\nBusinesses in Downtown and Northgate can get up to $5,000. Use it for new signs, better lighting, or ramps and wider doors.\n\nApply by January 31 at https://oakridge.example.gov/business/storefront.",
    heroImage: "/images/main-street.jpg", heroAlt: "A main street lined with small shops and cafe tables on a sunny morning",
    department: "economic-dev", audiences: ["businesses"], publishedAt: "2026-11-18T15:00:00Z", isPressRelease: true,
  }),
  mkPost({
    id: "p-leaf", slug: "leaf-collection", title: "Curbside leaf pickup runs through December 18",
    summary: "Rake leaves to the curb by 7 a.m. on your trash day. Keep piles out of the street and away from storm drains.",
    body: "Public Works picks up leaves at the curb through December 18.\n\nPut leaves at the edge of your yard by 7 a.m. on your trash day. Do not bag them. Keep piles out of the street so drains stay clear.",
    department: "public-works", audiences: ["residents"], publishedAt: "2026-11-10T15:00:00Z",
  }),
  mkPost({
    id: "p-safety", slug: "winter-fire-safety", title: "Stay safe with space heaters this winter",
    summary: "Keep heaters three feet from anything that can burn and turn them off when you leave the room.",
    body: "Oakridge Fire wants you warm and safe.\n\nKeep space heaters three feet from beds, curtains, and paper. Plug them straight into the wall. Turn them off when you leave the room or go to sleep.\n\nNeed a free smoke alarm? Call (555) 010-3300.",
    department: "public-safety", audiences: ["residents"], publishedAt: "2026-11-05T15:00:00Z",
  }),
  mkPost({
    id: "p-draft", slug: "ice-rink-opening", title: "Holiday ice rink opens downtown",
    summary: "The ice rink at Civic Plaza opens December 12 with free skate rentals on opening night.",
    body: "Lace up! The holiday ice rink returns to Civic Plaza.\n\nOpening night is Saturday, December 12, from 5 to 9 p.m. Skate rentals are free that night.",
    department: "parks", status: "in_review", publishedAt: null, authorId: "u-drafter",
    versions: [{ at: "2026-12-02T18:00:00Z", by: "u-drafter", title: "Holiday ice rink opens downtown", body: "First draft.", note: "Submitted for review" }],
  }),
];

export const seedAlerts: Alert[] = [
  { id: "a-elm", severity: "advisory", title: "Road closure: Elm Street (3rd–6th Ave)", message: "Closed through Dec 10 for water main repair. Detour via Oak Avenue.", createdAt: "2026-12-01T14:00:00Z", expiresAt: "2026-12-11T06:00:00Z" },
];

export const seedEvents: CivicEvent[] = [
  { id: "e-townhall", title: "2027 Budget Town Hall", start: "2026-12-11T00:00:00Z", end: "2026-12-11T02:00:00Z", location: "City Hall Council Chamber, 100 Civic Center Plaza", department: "council", description: "Public town hall on the proposed 2027 budget. Live stream available.", rsvpUrl: "https://oakridge.example.gov/rsvp/budget-town-hall", campaignSlug: "budget-2026" },
  { id: "e-rink", title: "Holiday Ice Rink Opening Night", start: "2026-12-12T23:00:00Z", end: "2026-12-13T03:00:00Z", location: "Civic Plaza", department: "parks", description: "Free skate rentals, cocoa, and music." },
  { id: "e-biz", title: "Storefront Boost Info Session", start: "2026-12-16T18:00:00Z", end: "2026-12-16T19:00:00Z", location: "Oakridge Public Library, Room B", department: "economic-dev", description: "Learn how to apply for storefront grants.", rsvpUrl: "https://oakridge.example.gov/rsvp/storefront" },
  { id: "e-vendor", title: "Summer Festival Vendor Workshop", start: "2027-01-14T00:00:00Z", end: "2027-01-14T01:30:00Z", location: "Riverside Park Pavilion", department: "parks", description: "Q&A for food trucks and makers applying to the 2027 festival.", campaignSlug: "summer-concert-series" },
  { id: "e-concert", title: "Summer Concert Series: Opening Night", start: "2027-06-05T00:00:00Z", end: "2027-06-05T03:00:00Z", location: "Riverside Park Bandshell", department: "parks", description: "Free outdoor concert kicking off the Summer Festival.", campaignSlug: "summer-concert-series" },
];

export const seedCampaigns: Campaign[] = [
  {
    slug: "summer-concert-series", title: "Oakridge Summer Festival & Concert Series", tagline: "Three weekends of free music in Riverside Park", department: "parks",
    heroImage: "/images/summer-festival.jpg", heroAlt: "Families on a park lawn at sunset in front of a lit bandshell stage",
    body: "Every Friday and Saturday in June, Riverside Park comes alive with free concerts, food trucks, and family activities.\n\nBring a blanket, bring your neighbors, and celebrate 25 years of the Oakridge Summer Festival.",
    planId: "plan-fest", startDate: "2027-06-04", endDate: "2027-06-26",
    survey: [
      { id: "q1", label: "How likely are you to attend?", type: "rating" },
      { id: "q2", label: "Which nights work best?", type: "choice", options: ["Fridays", "Saturdays", "Both"] },
      { id: "q3", label: "What would you like to see this year?", type: "text" },
    ],
  },
  {
    slug: "budget-2026", title: "Budget 2027: Your City, Your Say", tagline: "Help shape how Oakridge invests next year", department: "council",
    heroImage: "/images/town-hall.jpg", heroAlt: "Residents seated in a council chamber listening to a speaker at a podium",
    body: "The proposed 2027 budget is $142 million. Council will vote in January.\n\nCome to the town hall, read the budget summary, or take the short survey below.",
    planId: "plan-budget", startDate: "2026-11-15", endDate: "2027-01-20",
    survey: [
      { id: "q1", label: "How well do you understand the city budget?", type: "rating" },
      { id: "q2", label: "Top priority for new spending", type: "choice", options: ["Streets & sidewalks", "Parks", "Public safety", "Housing"] },
      { id: "q3", label: "Anything else Council should know?", type: "text" },
    ],
  },
];

export const seedPlans: MarketingPlan[] = [
  {
    id: "plan-fest", title: "Summer Festival 2027 Marketing Plan", department: "parks", template: "campaign", shareToken: "fest-7f3k2q",
    summary: "Grow attendance and vendor participation for the 25th anniversary festival while reaching Spanish-speaking families.",
    goals: [
      { goal: "Increase attendance", objectives: ["Reach 45,000 total visits across six nights (+15%)", "Grow festival SMS list to 3,000 subscribers by May 1"] },
      { goal: "Support local business", objectives: ["Fill 60 vendor spots by Feb 15", "50% of vendors based in Oakridge"] },
    ],
    audiences: ["Families with children", "Spanish-speaking households", "Regional visitors", "Local food trucks & makers"],
    keyMessages: ["Free, family-friendly fun every June weekend", "Celebrating 25 years of Oakridge together", "Shop and eat local at the festival"],
    tactics: [
      { id: "t-1", channel: "Newsroom + Email", description: "Festival announcement post and email to Parks subscribers", owner: "Maya Chen", due: "2026-11-24", cost: 0, campaignSlug: "summer-concert-series" },
      { id: "t-2", channel: "Social (FB/IG/Nextdoor)", description: "Vendor application push, 3 posts per week in January", owner: "Maya Chen", due: "2027-01-31", cost: 1200, campaignSlug: "summer-concert-series" },
      { id: "t-3", channel: "Print", description: "Bilingual posters at libraries, rec centers, and schools", owner: "Comms Team", due: "2027-04-15", cost: 2800 },
      { id: "t-4", channel: "SMS", description: "Weekly lineup reminder texts in June", owner: "Jordan Ellis", due: "2027-06-01", cost: 400, campaignSlug: "summer-concert-series" },
      { id: "t-5", channel: "Radio", description: "Spanish-language radio spots on KRIO", owner: "Comms Team", due: "2027-05-15", cost: 3500 },
    ],
    budget: 12000,
    timeline: [
      { milestone: "Announcement & vendor applications open", date: "2026-11-24" },
      { milestone: "Vendor deadline", date: "2027-02-15" },
      { milestone: "Lineup reveal", date: "2027-04-01" },
      { milestone: "Festival opens", date: "2027-06-04" },
      { milestone: "Post-event survey & report", date: "2027-07-15" },
    ],
    calendar: [
      { date: "2026-11-24", title: "Announcement post + email", channel: "Web/Email" },
      { date: "2027-01-06", title: "Vendor push week 1", channel: "Social" },
      { date: "2027-01-14", title: "Vendor workshop", channel: "Event" },
      { date: "2027-04-01", title: "Lineup reveal video", channel: "Social" },
      { date: "2027-06-01", title: "Opening weekend SMS", channel: "SMS" },
    ],
    updatedAt: "2026-12-01T17:00:00Z",
  },
  {
    id: "plan-budget", title: "Budget 2027 Engagement Plan", department: "council", template: "bond", shareToken: "budget-9x2m4p",
    summary: "Explain the proposed budget in plain language and collect resident input before the January vote.",
    goals: [{ goal: "Informed participation", objectives: ["800 survey responses", "150 town hall attendees (in person + live)"] }],
    audiences: ["Homeowners and renters", "Business owners", "Neighborhood associations"],
    keyMessages: ["Your input shapes the final budget", "Where every dollar goes, in plain language"],
    tactics: [
      { id: "b-1", channel: "Newsroom", description: "Town hall announcement", owner: "Jordan Ellis", due: "2026-11-30", cost: 0, campaignSlug: "budget-2026" },
      { id: "b-2", channel: "Utility bill insert", description: "Budget at-a-glance insert", owner: "Finance", due: "2026-12-01", cost: 1900 },
    ],
    budget: 4500,
    timeline: [{ milestone: "Town hall", date: "2026-12-10" }, { milestone: "Council vote", date: "2027-01-20" }],
    calendar: [{ date: "2026-11-30", title: "Announcement", channel: "Web" }, { date: "2026-12-10", title: "Town hall live stream", channel: "Event" }],
    updatedAt: "2026-11-29T17:00:00Z",
  },
];

export const planTemplates: Record<MarketingPlan["template"], Pick<MarketingPlan, "summary" | "goals" | "audiences" | "keyMessages" | "timeline">> = {
  annual: { summary: "Department-wide communications priorities for the year.", goals: [{ goal: "Build awareness of city services", objectives: ["Grow subscribers 20%", "Publish 2 plain-language posts per week"] }, { goal: "Increase trust", objectives: ["Respond to press inquiries within 24 hours"] }], audiences: ["All residents", "Businesses", "Media"], keyMessages: ["Oakridge delivers reliable services"], timeline: [{ milestone: "Q1 review", date: "" }, { milestone: "Q2 review", date: "" }, { milestone: "Q3 review", date: "" }, { milestone: "Year-end report", date: "" }] },
  crisis: { summary: "How we communicate in the first hour, day, and week of an emergency.", goals: [{ goal: "Protect life safety", objectives: ["First public alert within 15 minutes", "Updates every 60 minutes during active incidents"] }], audiences: ["Affected neighborhoods", "Media", "Council", "Staff"], keyMessages: ["What happened", "What residents should do now", "When we will update next"], timeline: [{ milestone: "0–15 min: holding statement", date: "" }, { milestone: "1 hour: first update", date: "" }, { milestone: "After-action report", date: "" }] },
  bond: { summary: "Neutral, factual education on a bond or budget measure (no advocacy with public funds).", goals: [{ goal: "Informed voters", objectives: ["Reach every household twice", "Host 3 info sessions"] }], audiences: ["Registered voters", "Property owners"], keyMessages: ["What the measure funds", "What it costs per household", "How to vote"], timeline: [{ milestone: "Fact sheet published", date: "" }, { milestone: "Election day", date: "" }] },
  campaign: { summary: "", goals: [{ goal: "", objectives: [""] }], audiences: [], keyMessages: [], timeline: [] },
};

/* ---------- 6 months of archive history ---------- */
const archiveTopics: [DepartmentId, ArchiveKind, string][] = [
  ["public-works", "post", "Street sweeping schedule"], ["parks", "post", "Pool season hours"], ["council", "press", "Council approves park bond"],
  ["public-safety", "alert", "Severe thunderstorm warning"], ["economic-dev", "post", "New business openings"], ["communications", "email", "Oakridge Monthly newsletter"],
  ["public-works", "sms", "Boil water advisory lifted"], ["parks", "social", "Summer camp registration"], ["council", "post", "Council meeting agenda"],
  ["public-safety", "post", "National Night Out recap"], ["public-works", "alert", "Boil water advisory: Northgate"], ["parks", "email", "Fall programs guide"],
];
export function buildArchive(): ArchiveEntry[] {
  let chain: ArchiveEntry[] = [];
  let i = 0;
  for (let m = 5; m <= 10; m++) {
    for (let k = 0; k < 6; k++) {
      const t = archiveTopics[(i * 5 + k) % archiveTopics.length]!;
      const day = 2 + k * 4;
      const recipients = 1800 + ((i * 397) % 6200);
      chain = appendArchive(chain, {
        id: `ar-${m}-${k}`, kind: t[1], department: t[0], title: `${t[2]} (${["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"][m - 5]} 2026)`,
        body: `${t[2]}. Official communication from the ${t[0].replace("-", " ")} department, City of Oakridge.`,
        authorId: i % 2 ? "u-publisher" : "u-reviewer", at: new Date(Date.UTC(2026, m, day, 15)).toISOString(),
        metrics: { recipients, opens: Math.round(recipients * (0.38 + (i % 7) / 50)), clicks: Math.round(recipients * (0.05 + (i % 5) / 100)) },
        retentionYears: t[1] === "social" ? 2 : 5, legalHold: i === 9,
      });
      i++;
    }
  }
  for (const p of seedPosts.filter((x) => x.status === "published").reverse()) {
    chain = appendArchive(chain, { id: `ar-${p.id}`, kind: "post", department: p.department, title: p.title, body: `${p.summary}\n\n${p.body}`, authorId: p.authorId, at: p.publishedAt!, metrics: { recipients: 4200, opens: 1890, clicks: 410 }, retentionYears: 5, legalHold: false });
  }
  return chain.sort((a, b) => a.seq - b.seq);
}

export const seedSubscribers: Subscriber[] = (["Downtown", "Northgate", "Riverside", "Westfield", "Eastwood Hills"] as const).flatMap((zone, zi) =>
  Array.from({ length: 6 + zi * 3 }, (_, n): Subscriber => ({
    id: `s-${zi}-${n}`, channel: n % 3 === 0 ? "sms" : "email", contact: n % 3 === 0 ? `+1555000${zi}${String(n).padStart(3, "0")}` : `resident${zi}${n}@example.com`,
    topics: n % 2 ? ["parks", "council"] : ["public-works"], zones: [zone], zone, status: n === 4 ? "unsubscribed" : "active", token: `tok-${zi}-${n}`,
    createdAt: new Date(Date.UTC(2026, 6 + (n % 5), 1 + n)).toISOString(),
    consent: { at: new Date(Date.UTC(2026, 6 + (n % 5), 1 + n)).toISOString(), text: "I agree to receive automated texts/emails from the City of Oakridge. Msg & data rates may apply. Reply STOP to cancel.", confirmedAt: new Date(Date.UTC(2026, 6 + (n % 5), 1 + n, 1)).toISOString() },
  })),
);

export const seedFeedback: FeedbackResponse[] = [
  { id: "f1", campaignSlug: "budget-2026", answers: { q1: "3", q2: "Streets & sidewalks", q3: "Please fix potholes on 9th." }, at: "2026-12-01T19:00:00Z" },
  { id: "f2", campaignSlug: "summer-concert-series", answers: { q1: "5", q2: "Both", q3: "More shade tents!" }, at: "2026-11-28T19:00:00Z" },
];
export const seedMedia: MediaContact[] = [
  { id: "m1", name: "Dana Whitfield", outlet: "Oakridge Herald", email: "dwhitfield@herald.example.com", phone: "(555) 010-7711", beat: "City Hall" },
  { id: "m2", name: "Luis Ortega", outlet: "KRIO 101.5 (Spanish)", email: "news@krio.example.com", phone: "(555) 010-7722", beat: "Community" },
  { id: "m3", name: "Ava Brooks", outlet: "Channel 8 News", email: "abrooks@ch8.example.com", phone: "(555) 010-7733", beat: "Public safety" },
];
export const seedInquiries: PressInquiry[] = [
  { id: "i1", reporter: "Dana Whitfield", outlet: "Oakridge Herald", topic: "Elm Street repair cost and timeline", deadline: "2026-12-04T22:00:00Z", status: "in_progress", assignee: "Jordan Ellis", receivedAt: "2026-12-02T16:00:00Z" },
  { id: "i2", reporter: "Ava Brooks", outlet: "Channel 8 News", topic: "Budget town hall on-camera interview", deadline: "2026-12-09T20:00:00Z", status: "new", assignee: "Priya Raman", receivedAt: "2026-12-03T12:00:00Z" },
];
export const seedAssets: BrandAsset[] = [
  { id: "as1", name: "City seal (full color)", kind: "logo", url: "/oakridge-seal.svg", alt: "City of Oakridge seal", usage: "Official documents and web. Do not alter colors." },
  { id: "as2", name: "Summer Festival photo", kind: "photo", url: "/images/summer-festival.jpg", alt: "Families at the Riverside Park bandshell", usage: "Parks campaigns. Credit: City of Oakridge." },
  { id: "as3", name: "Downtown Main Street", kind: "photo", url: "/images/main-street.jpg", alt: "Main street shops and cafe tables", usage: "Economic development materials." },
  { id: "as4", name: "Council chamber", kind: "photo", url: "/images/town-hall.jpg", alt: "Council chamber during a town hall", usage: "Council and budget communications." },
  { id: "as5", name: "Press release template", kind: "template", url: "/templates/press-release.txt", alt: "", usage: "Plain-text press release layout with boilerplate." },
];
export const seedHolding: HoldingStatement[] = [
  { id: "h1", title: "Boil water advisory", scenario: "Water pressure loss or contamination", body: "The City of Oakridge has issued a boil water advisory for [AREA]. Boil water for one minute before drinking or cooking. We will update you by [TIME]. Details: oakridge.example.gov/alerts", approvedBy: "City Manager, 2026-09-01" },
  { id: "h2", title: "Severe weather", scenario: "Tornado or severe storm warning", body: "A [WARNING TYPE] is in effect for Oakridge until [TIME]. Go indoors to a lowest-floor interior room now. Follow official updates at oakridge.example.gov/alerts.", approvedBy: "Emergency Manager, 2026-09-01" },
  { id: "h3", title: "Active police incident", scenario: "Police activity requiring area avoidance", body: "Oakridge Police are responding to an incident near [LOCATION]. Please avoid the area. There is no danger to the public at this time. Next update by [TIME].", approvedBy: "Police Chief, 2026-09-01" },
];
export const seedAudit: AuditEntry[] = [
  { id: "au1", at: "2026-12-01T14:00:00Z", actor: "Priya Raman (Publisher)", action: "published", target: "Elm Street closed for water main repair" },
  { id: "au2", at: "2026-12-02T18:00:00Z", actor: "Maya Chen (Parks Drafter)", action: "submitted for review", target: "Holiday ice rink opens downtown" },
];
