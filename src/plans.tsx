const plans = [
  {
    name: "Launch website",
    label: "Launch",
    who: "For a local business that needs calls and quote requests.",
    price: 0,
    monthly: 79,
    features: [
      "Six months · $474 total",
      "Up to 3 pages and one inquiry form",
      "Static export after six paid months",
      "One revision round",
      "30 minutes of small edits each month",
      "Target first preview in 5 business days",
    ],
  },
  {
    name: "Website Plus",
    label: "Plus",
    who: "For a team that takes appointments and changes content often.",
    price: 495,
    monthly: 125,
    features: [
      "Up to 8 pages",
      "Two revision rounds",
      "60 minutes of small edits each month",
      "One supported scheduler embed",
      "Target first preview in 10 business days",
    ],
  },
];
export function Plans() {
  return (
    <section className="plans" aria-label="Compare managed plans">
      <h2>
        Choose your level of <em>care.</em>
      </h2>
      <div className="planGrid">
        {plans.map((plan) => (
          <div key={plan.name}>
            <h3>{plan.label}</h3>
            <p>{plan.who}</p>
            <div className="planPrice">
              <b>${plan.price}</b> setup + <b>${plan.monthly}</b>/month
            </div>
            <ul>
              {plan.features.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <a
              className="btn"
              href={"/start?package=" + encodeURIComponent(plan.name)}
            >
              Ask about {plan.label}
            </a>
          </div>
        ))}
      </div>
      <p>
        Launch starts with $79 at kickoff for the first month of hosting from publication. Five more monthly payments follow. After six months, continue monthly only by opting in. Plus bills setup upfront and runs month to month from launch. Both include hosting, SSL, a contact form and upkeep. Edit time expires
        each month. Additional approved work costs $60/hour in 15-minute
        increments. Domains and paid tools are separate. Timing starts after
        payment, materials and access are in place.
      </p>
    </section>
  );
}
