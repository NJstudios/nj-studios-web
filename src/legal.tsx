import { excluded, excludeHere } from "./traffic";
import { useEffect, useState } from "react";
import { Dialog } from "./concept";
export function Legal({ privacy }: { privacy: boolean }) {
  const [off, setOff]=useState(false);
  const [warning, warn]=useState(false);
  useEffect(()=>{setOff(excluded());if(location.hash==="#measurement")document.getElementById("measurement")?.scrollIntoView()},[]);
  return (
    <article className="bodyB legalB">
      <h1>{privacy ? "Privacy notice" : "Website terms"}</h1>
      <p>Brim · Noah Morris · Atlanta, Georgia · December 28, 2026</p>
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
          <h2 id="measurement">Website analytics</h2>
          <p>On public pages, Brim uses Cloudflare Web Analytics for page views and performance. We also measure sources, pages, button categories, active time and completed requests. A link in a Brim message may contain a code that connects this visit, its clicks, active time and booking outcome with the business we contacted. Anyone using a forwarded link can be counted under that business. A random tab ID resets after 30 minutes of inactivity. A random browser ID lasts up to 30 days. We compare keyed codes derived from IP addresses to spot repeat networks and filter our own tests. Our analytics table excludes raw IP addresses, form values and contact details. We remove records older than 30 days when visits or reports arrive.</p>
          <p>We skip measurement for Do Not Track and Global Privacy Control. You can also change this browser’s preference for future visits.</p>
          <button type="button" className="primeB" onClick={()=>{if(excludeHere(!off)){setOff(!off);warn(false)}else warn(true)}}>{off?"Resume measurement on this browser":"Exclude this browser from analytics"}</button>
          <p role="status">{warning?"Storage unavailable. Check browser privacy settings.":off?"This browser is excluded.":""}</p>
          <h2>When you book a call</h2><p>We store your name, phone, email, request and appointment time to arrange the call and follow up. We use Google Calendar and Google Apps Script to schedule calls and send booking and cancellation emails. A private cancellation link is included in the calendar download. Keep it private. Cancelling frees the time and marks the request cancelled in our records.</p><h2>When you compare your business</h2>
          <p>Calculations run in your browser. Booking a call sends Brim your selected goal, industry and any completed pair of monthly counts for that comparison along with its scenario. Financial estimates stay on your device. We use these to respond to your request. Published benchmarks describe the source samples. Examples are hypothetical.</p>
          <h2>When you preview a site</h2>
          <p>
            When you continue with a website, we send its domain to our server,
            check public DNS through Cloudflare and request the public homepage.
            A small automated classifier uses an excerpt of its text to suggest
            a category, business name, headline, services, city, phone, color and button. The draft may load a photo directly from that site in your browser. Basic controls update on your device. Submitting a custom request includes your notes and selected design details. Brim does not save the fetched
            HTML to the inquiry database or use it to train the model.
          </p>
          <p>
            Choosing Current site may load that website in your browser. Its
            operator and embedded providers may receive your IP address and
            device details under their own privacy policies. Only preview an
            authorized site. A screenshot you select for comparison stays in
            your browser. It is not sent with your proposal.
          </p>
          <p>As you pause while typing or select Apply changes, Brim sends design instructions, service labels, city, site category and goal to its own server for a suggestion. This step does not send the contact form, website address or screenshots. The preview model runs on our server without an external AI provider. It does not save these requests to the inquiry database. Keep personal or sensitive details out of your notes and review suggested copy before submitting.</p>
          <h2>Private project links</h2>
          <p>Anyone with an active link can view the proposal, billing details or handoff and may respond to an offer. Keep links private. We store project details, links, replies and payment references for service and recordkeeping. Contact Noah to disable a link. Access to files on other services follows their own sharing settings. Offer responses request a follow-up and do not create a contract.</p>
          <h2>When you send a request</h2>
          <p>
            We store the contact details, business, website and project
            information you submit in a hosted database. Noah may import the
            request into a private business workspace, reply using email
            providers and use your information to prepare a proposal or deliver
            a project. If you pay through Stripe, Stripe processes your billing
            details and sends us payment status. For payment confirmation we may briefly store a reference to your review link in this browser tab. A request does not sign you up
            for a mailing list. We do not sell your details.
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
          <h2>Review and launch</h2>
 <p>For eligible Launch sites we confirm a preview deadline by email. The 48-hour window begins with that confirmation and covers the agreed preview. Publication depends on design approval, payment and any required domain access or provider verification. Custom applications and integrations have separate timelines. Review is free and a request for changes does not authorize payment.</p>
 <p>Anyone with your review link can respond. Only share it with the authorized business contact. We record your review choice. A private review link can unlock prepared project resources after Stripe confirms payment. The agreement identifies what transfers, any third-party licenses and ongoing services. A link alone does not transfer account ownership.</p>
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
            The $19.99 fix covers one agreed change and one revision. Launch costs
            $49.99 monthly with no setup fee or minimum term. Billing starts at
            publication after written approval. Cancel by email before the next
            payment. Hosting and edits end at the end of the paid month. No
            early termination or export fee. Request a static copy within 30
            days after service ends. Forms, hosting and outside integrations
            need separate setup.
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
  const [open, set] = useState(false);
  return (
    <>
      <button className="sourcesB" onClick={() => set(true)}>
        See plans &amp; sources
      </button>
      {open && (
        <Dialog close={() => set(false)}>
          <div className="comparePrices">
            <h2>Atlanta-area plans</h2>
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
                    <td>$49.99/mo</td>
                    <td>Month to month</td>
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
              The first three outside subscriptions advertise zero down. Honest
              Treads is a separate one-time example. Advertised offers checked
              December 27, 2026. Hosting, support and ownership differ. Select a
              provider for current terms. Totals exclude taxes and extras.
            </small>
          </div>
        </Dialog>
      )}
    </>
  );
}
