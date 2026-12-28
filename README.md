# Brim

Public marketing site, eight fictional service experiences and the compiled synthetic Growth CRM demo. React, TypeScript, Vite static prerendering and a Worker backed by a single D1 inquiry table. No real client files belong here.

## Development

Use Node 26, npm and Chrome on Windows, Linux or macOS. Run `npm ci` then `npm run dev`. With the preview at http://localhost:4173, run `npm test` in a second terminal. Use `npm run build` for the release. Set BASE to a deployed root with no trailing slash for remote browser tests. Browser tests intercept both successful form submissions. Manual local submissions stay in .local/test.db.

## Request notifications

The hosted Worker saves the brief first and returns an eight-character receipt. Set the secret bindings `BRIM_ALERT_ACCOUNT`, `BRIM_ALERT_TOKEN` and `BRIM_ALERT_TO` only on the production host. Use one verified owner destination and an account-scoped Email Sending Edit token. No customer address is used for sending. Preserve the existing inbox verification and Stripe settings when rotating secrets.

The authenticated Website inbox is the source for all requests. Opening it or saving a request checks the queue. Alerts expire after a day. A temporary rejection can retry twice at intervals of at least five minutes as activity occurs. Inspect ambiguous outcomes manually to avoid duplicates. Queued or accepted mail can still be filtered by the receiving provider.

## Brand and reuse

Keep the blue leaf mark and DM Sans wordmark together with a clear margin of one leaf width. Use #304BFF for primary actions, #151518 for text, white for surfaces, DM Sans for reading, Bodoni Moda italic for short emphasis. Keep the offer visible as both setup and ongoing management. Call all fictional work concepts. Use public/mark.svg and public/social.png. See PHOTOS.md for Unsplash sources. Font packages include their licenses.

- Edit src/catalog.ts for the eight demos. The three service industries share booking components in src/concept.tsx. src/extra.tsx controls the shop, café, photography, construction and journal flows. All transactions are simulated. No credentials belong in client config.
- Run `node kit/build.mjs` for a separate static starter in .local/client-preview. For a real job, work in a separate private checkout. Copy kit/example.json into that workspace, replace photos, text, opening hours, typography, metadata, sections, prices and contacts. Use `node kit/build.mjs path/to/config.json path/to/approved-images` in a fresh directory for each job. Supply trusted public assets, including the logo, and a reviewed HTTPS form handler that accepts email and message. Confirm the analytics consent model and booking link before switching concept to false. Only deploy the generated site after its own review. The sample config does not send data.
- Refresh the embedded software from a tested public StudioOS build only. Run `node sync.mjs` after checking the public demo and screenshots. Review changed assets, retire obsolete generated hashes and verify the absence of private data before committing. The public app has no production business API client.

## Release

The live preview is https://nj-studios.obliviousobserver.chatgpt.site. Use the Sites publishing integration for this project. Build, save the matching commit and archive, then deploy to the existing public audience. The source manifest binds DB and migrations from drizzle. Add schema changes in schema.ts and generate via `npx drizzle-kit generate`. Never edit applied migrations. Only the public verification key goes into INBOX_VERIFY_KEY on the server. Do not copy the signing key. The inbox rejects anonymous requests and returns up to 100 recent records on signed requests. No outgoing messages or payment processing. Use Sites database controls for review/export and retention. Monitor storage and spam.

GitHub Actions automatically tests pushes to main and pull requests, then uploads a release artifact. It cannot publish to this Sites URL on its own. An optional separate Workers deployment is gated by DEPLOY_WORKER=true. For migration only, provision a D1 database named nj-inquiries, configure repository variables D1_ID and INBOX_VERIFY_KEY and Actions secrets CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN, review plan and permissions, migrate records, update all canonical references and the private inbox origin before cutover. Keep this off until approval. See [Workers](https://developers.cloudflare.com/workers/static-assets/binding/) and [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/). Recheck [Sites limits](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) before January 31, 2027.
