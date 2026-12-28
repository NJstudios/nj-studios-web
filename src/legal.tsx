export function Legal({ privacy }: { privacy: boolean }) {
  return (
    <article className="bodyB legalB">
      <h1>{privacy ? "Privacy notice" : "Website terms"}</h1>
      <p>Brim · Noah Morris · Atlanta, Georgia · December 27, 2026</p>
      {privacy ? (
        <>
          <h2>When you explore</h2>
          <p>
            Brim uses Cloudflare and Sites infrastructure to serve pages, handle
            requests and protect the site. These services may process technical
            information such as IP address, request time, device and browser
            details. Brim does not place advertising pixels on these pages. Demo
            choices, sample orders and calculator entries are simulations. Use
            fictional data.
          </p>
          <h2>When you preview a site</h2>
          <p>
            When you continue with a website, we send its domain to our server,
            check public DNS through Cloudflare and request the public homepage.
            A small automated classifier uses an excerpt of its text to suggest
            a design category. You can change it. Brim does not save the fetched
            HTML to the inquiry database or use it to train the model.
          </p>
          <p>
            Choosing Current site may load that website in your browser. Its
            operator and embedded providers may receive your IP address and
            device details under their own privacy policies. Only preview an
            authorized site. A screenshot you select for comparison stays in
            your browser. It is not sent with your proposal.
          </p>
          <h2>When you send a request</h2>
          <p>
            We store the contact details, business, website and project
            information you submit in a hosted database. Noah may import the
            request into a private business workspace, reply using email
            providers and use your information to prepare a proposal or deliver
            a project. A request does not sign you up for a mailing list. We do
            not sell your details.
          </p>
          <p>
            We keep information as needed for follow-up, service, recordkeeping
            and legal obligations. We may provide records to service providers
            for these purposes or if required by law. Email us to request
            access, correction or deletion. We may verify your identity and
            retain records we must keep.
          </p>
        </>
      ) : (
        <>
          <h2>Using Brim</h2>
          <p>
            These pages describe business services offered by Noah Morris under
            the Brim name. Only submit information you have permission to share.
            Do not submit passwords, payment details, private customer data or
            sensitive records. Use the preview only with public sites you own or
            are authorized to evaluate.
          </p>
          <h2>Previews and examples</h2>
          <p>
            Concept sites and Growth use illustrative data. Their bookings,
            orders and payments are simulated. Website suggestions are
            automated, may be inaccurate and do not grant rights to another
            site’s content. Third-party sites and trademarks belong to their
            respective owners.
          </p>
          <h2>Proposals and payment</h2>
          <p>
            Sending a request is free. It does not create a contract, reserve a
            delivery date or authorize a charge. We confirm compatibility and
            agree on scope and price in writing before invoicing. The signed
            agreement controls, including revisions, deadlines, refunds and
            ownership. Prices are in USD. Taxes, domains and third-party
            services may cost extra.
          </p>
          <h2>Changes and cancellation</h2>
          <p>
            The $99 fix covers one agreed change and one revision. Launch
            requires six $79 payments from publication, with the first prepaid
            at kickoff. It ends after six months unless you opt in. If you
            cancel before launch, completed work may cost up to $79 plus
            approved extras. A static export is available after six paid months
            if requested within 30 days of service ending. Hosting, forms and
            outside integrations do not transfer automatically.
          </p>
          <p>
            Plus is $495 upfront and $125 monthly from launch. Cancel by email
            before renewal. Static export starts at $450 and drops by $37.50 per
            paid month to zero. Launch includes 30 minutes of small edits per
            month and Plus includes 60. Unused time expires. Additional approved
            time is $60 per hour in 15-minute increments.
          </p>
          <h2>Results</h2>
          <p>
            Price comparisons are dated examples of different offers. The
            calculator illustrates a hypothetical break-even point. Traffic,
            sales, search position and income are not guaranteed.
          </p>
        </>
      )}
      <h2>Contact</h2>
      <p>
        <a href="mailto:noah@madebybrim.com">noah@madebybrim.com</a> ·{" "}
        <a href={privacy ? "/terms/" : "/privacy/"}>
          {privacy ? "Website terms" : "Privacy notice"}
        </a>
      </p>
    </article>
  );
}
export function Compare() {
  return (
    <details className="comparePrices">
      <summary>
        Compare website prices <span>Atlanta area</span>
      </summary>
      <div>
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Pages</th>
              <th>Rate</th>
              <th>Term</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>Brim Launch</th>
              <td>Up to 3</td>
              <td>$79/mo</td>
              <td>6 months · $474</td>
            </tr>
            <tr>
              <th>
                <a
                  href="https://grippycode.com/website-design-atlanta"
                  target="_blank"
                  rel="noreferrer"
                >
                  Grippy Code
                </a>
              </th>
              <td>1</td>
              <td>$79/mo</td>
              <td>Month to month</td>
            </tr>
            <tr>
              <th>
                <a
                  href="https://wiseguystechnologies.com/website-plans/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Wise Guys
                </a>
              </th>
              <td>Up to 5</td>
              <td>$149/mo</td>
              <td>12 months · $1,788</td>
            </tr>
            <tr>
              <th>
                <a
                  href="https://www.dunwoodywebdesigns.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Dunwoody Web Designs
                </a>
              </th>
              <td>5</td>
              <td>$150/mo</td>
              <td>12 months · $1,800</td>
            </tr>
            <tr>
              <th>
                <a
                  href="https://honesttreads.net/web-design-woodstock-ga"
                  target="_blank"
                  rel="noreferrer"
                >
                  Honest Treads
                </a>
              </th>
              <td>1</td>
              <td>$99</td>
              <td>One-time build</td>
            </tr>
          </tbody>
        </table>
      </div>
      <small>
        Advertised offers checked December 27, 2026. Hosting, support and
        ownership differ. Select a provider for current terms. Totals exclude
        taxes and extras.
      </small>
    </details>
  );
}
