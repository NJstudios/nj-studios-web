const plans: Record<string, [string, string]> = {
  paint: [
    "Painting",
    "Let customers try a paint color and request an estimate.",
  ],
  buffet: [
    "Other services",
    "Help catering customers plan a menu within budget and request a date.",
  ],
  detail: [
    "Other services",
    "Match a detailing package to a vehicle and show available times.",
  ],
  garden: ["Landscaping", "Collect yard details and schedule an estimate."],
  barber: [
    "Barbershops",
    "Let customers choose a cut, barber and available time.",
  ],
  shop: [
    "Online retail",
    "Make it easy to pick a product and check out on a phone.",
  ],
  cafe: [
    "Other services",
    "Take café orders online and let customers choose a pickup time.",
  ],
  photo: [
    "Other services",
    "Show photography packages and check a date before a consultation.",
  ],
  build: [
    "Construction & contracting",
    "Qualify a project and arrange a site visit.",
  ],
  journal: ["Other services", "Turn readers into subscribers and inquiries."],
  wash: [
    "Other services",
    "Collect exterior cleaning details and offer a callback time.",
  ],
  hvac: [
    "Air conditioning",
    "Separate urgent HVAC calls from routine service appointments.",
  ],
  roof: [
    "Roofing & gutters",
    "Collect roof details and schedule an inspection.",
  ],
  tree: [
    "Other services",
    "Collect tree work details before an estimate visit.",
  ],
  plumbing: [
    "Plumbing",
    "Help customers schedule routine plumbing jobs and call for emergencies.",
  ],
  electric: [
    "Electrical",
    "Qualify an installation before booking an electrician.",
  ],
  clean: [
    "House cleaning",
    "Match cleaning needs to an available appointment.",
  ],
  event: [
    "Other services",
    "Check event dates and photography coverage before quoting.",
  ],
  project: [
    "Landscaping",
    "Collect outdoor project plans and arrange a walkthrough.",
  ],
  wrap: [
    "Other services",
    "Collect vehicle and artwork details for a wrap quote.",
  ],
};
export const bookingLink = (key: string) =>
  "/preview/?demo=" + encodeURIComponent(key);
export function bookingPreset(params: URLSearchParams) {
  const key = params.get("demo") || "";
  return Object.hasOwn(plans, key) ? plans[key] : undefined;
}
