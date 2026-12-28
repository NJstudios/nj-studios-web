// Each benchmark has a distinct denominator. Only like-for-like rates get a chart marker.
export const trades: Record<string, [number, string, string]> = {
  Landscaping: [
    6.42,
    "yard estimate",
    "Check the ZIP code and ask about the work and lot size. Let homeowners choose a visit on a day your crew is already nearby.",
  ],
  Painting: [
    10.8,
    "painting estimate",
    "Ask about rooms, surfaces and ceiling height. Let owners add a photo and choose a time for a walkthrough.",
  ],
  Plumbing: [
    7.63,
    "service visit",
    "Separate urgent leaks from routine work. Keep emergency calls one tap away and let routine repairs reserve an arrival window.",
  ],
  Electrical: [
    9.08,
    "service visit",
    "Route hazards to an urgent call. For installations, collect a panel photo and show slots for a qualified electrician.",
  ],
  "Air conditioning": [
    6.56,
    "service visit",
    "Ask whether the system is down or due for maintenance. Offer available tune-up slots and route urgent requests to dispatch.",
  ],
  "Heating & furnaces": [
    7.48,
    "service visit",
    "Offer tune-up times by furnace type and service area, with a separate urgent help option for loss of heat.",
  ],
  "House cleaning": [
    17.65,
    "cleaning",
    "Collect bedroom count, cleaning type and frequency. Show openings long enough for that size home.",
  ],
  "Window cleaning": [
    13.58,
    "window cleaning",
    "Ask for window count, floor count and interior or exterior work. Offer slots that match the crew and equipment.",
  ],
  "Roofing & gutters": [
    3.7,
    "roof inspection",
    "Let homeowners flag a leak, add photos and pick an inspection window. Keep storm emergencies separate.",
  ],
  "Construction & contracting": [
    2.61,
    "site visit",
    "Ask for project type, budget range and location. Invite qualified homeowners to choose a walkthrough time.",
  ],
  "Handyman services": [
    13.45,
    "repair",
    "Collect a short punch list and photos. Offer small-job slots and route larger jobs to an estimate.",
  ],
  "Pools & spas": [
    10.89,
    "pool service",
    "Ask for pool type and service ZIP. Show maintenance openings on an existing route.",
  ],
};
export const studios: Record<string, number> = {
  Salons: 30,
  "Nail salons": 42,
  Barbershops: 60,
  "Waxing centers": 37,
  "Membership spas": 25,
};
export const shop = "Online retail";
export const other = "Other services";
export const industries = [
  ...Object.keys(trades),
  ...Object.keys(studios),
  shop,
  other,
];
export type Metric = "booking" | "ads" | "quotes" | "online" | "checkout";
export function metrics(industry: string): Metric[] {
  if (industry === shop) return ["checkout"];
  if (studios[industry]) return ["online", "booking"];
  if (trades[industry]) return ["booking", "ads", "quotes"];
  return ["booking"];
}
export const labels = {
  booking: "Appointments",
  ads: "Search ads",
  quotes: "Quotes won",
  online: "Online booking",
  checkout: "Online sales",
};
export const example = {
  booking: ["Inquiries", "Booked visits", 40, 15, "bookings"],
  ads: ["Paid search clicks", "Conversions", 500, 25, "conversions"],
  quotes: ["Quotes sent", "Jobs won", 40, 16, "jobs"],
  online: ["Appointments", "Booked online", 100, 20, "online bookings"],
  checkout: ["Store sessions", "With a purchase", 2000, 20, "buying sessions"],
} as const;
export function evidence(field: string, metric: Metric) {
  const ad = trades[field]?.[0];
  const online = studios[field];
  const data = {
    booking: ad
      ? {
          value: "80%",
          copy: "of U.S. homeowners surveyed consider online booking when choosing a service pro.",
          source: "Housecall Pro · 1,040 homeowners, 2025",
          url: "https://www.housecallpro.com/resources/home-service-customer-service-report-trends-statistics/",
          scope:
            "Across home services. This measures preference, not the share of inquiries that book.",
          marker: null,
        }
      : null,
    ads: {
      value: ad?.toFixed(2) + "%",
      copy:
        "median conversion rate for " + field.toLowerCase() + " search ads.",
      source: "LocaliQ · 2025 benchmarks",
      url: "https://localiq.com/blog/home-services-search-advertising-benchmarks/",
      scope:
        "3,211 U.S. campaigns across home services, Apr 2024–Mar 2025. Compare tracked actions per paid search click only. Campaign goals vary.",
      marker: ad,
    },
    quotes: {
      value: ">50%",
      copy: "of quotes become jobs for most home service pros surveyed.",
      source: "Jobber · 2026 trends",
      url: "https://www.getjobber.com/home-service-trends-report/",
      scope:
        "Self-reported across home services. The line marks half of quotes won, a threshold rather than a trade average.",
      marker: 50,
    },
    online: {
      value: online + "%",
      copy:
        "average share of appointments booked online for " +
        field.toLowerCase() +
        ".",
      source: "Zenoti · 2025 benchmarks",
      url: "https://www.zenoti.com/thecheckin/beauty-wellness-industry-statistics-2025",
      scope:
        "Compare how people book. Moving an existing booking online adds no new appointment.",
      marker: online,
    },
    checkout: {
      value: "1.5%",
      copy: "median share of Shopify sessions with a purchase.",
      source: "Littledata · 530 stores, Dec 2026",
      url: "https://www.littledata.io/ecommerce-conversion-rate",
      scope:
        "90 days of Google Analytics sessions at qualifying Shopify stores. Results vary by device and traffic source.",
      marker: 1.5,
    },
  };
  return data[metric];
}
export function playbook(field: string, metric: Metric, method: string) {
  const service = trades[field];
  const kind = service?.[1] || "appointment";
  const feature =
    service?.[2] ||
    "Ask for the service and show times with the right person. Let customers book without waiting for a reply.";
  if (metric === "checkout")
    return [
      "Make the total clear before checkout",
      "Show delivery dates and shipping costs on the product page. Offer guest checkout and keep the cart intact when customers go back.",
      "Compare purchasing sessions per 100 store sessions. Check refunds and order value alongside conversion.",
    ];
  if (metric === "quotes")
    return [
      "Let customers accept the quote on their phone",
      "Put the scope, total and next available " +
        kind +
        " date on one page. Let customers approve or ask a question there.",
      "Compare jobs won per 100 quotes after giving both groups the same time to respond. Check the margin on won jobs.",
    ];
  if (metric === "ads")
    return [
      "Match the page to the search",
      "Send each ad to its own service page with a single next step. " +
        feature,
      "Track one consistent conversion per click. Compare similar searches and budgets, then check how many leads became paying customers.",
    ];
  if (metric === "online")
    return [
      "Move routine bookings online",
      "Match service duration with staff availability. Add a direct booking link to your business profile and let customers reschedule themselves.",
      "Count online bookings and total appointments separately. Check whether calls drop and staff time is saved.",
    ];
  const live = method === "Live calendar";
  return [
    live
      ? "Fill openings when people cancel"
      : method === "Request form"
        ? "Turn requests into confirmed visits"
        : service
          ? "Let people book a " + kind + " online"
          : "Let customers choose a time after hours",
    live
      ? "Offer a waitlist by service and time preference. When a slot opens, let the next interested customer claim it. Confirm it once and close the slot."
      : feature,
    "Compare booked visits per 100 inquiries with the same lead sources. Track attended visits and paid jobs separately.",
  ];
}
