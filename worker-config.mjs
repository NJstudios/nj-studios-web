import fs from "node:fs";
const { D1_ID, INBOX_VERIFY_KEY } = process.env;
if (!D1_ID || !INBOX_VERIFY_KEY)
  throw Error("Set database ID and verification key");
fs.writeFileSync(
  "wrangler.json",
  JSON.stringify({
    name: "nj-studios-web",
    main: "worker/index.js",
    compatibility_date: "2026-01-01",
    assets: { directory: "./dist/client", binding: "ASSETS" },
    d1_databases: [
      {
        binding: "DB",
        database_id: D1_ID,
        database_name: "nj-inquiries",
        migrations_dir: "drizzle",
      },
    ],
    vars: { INBOX_VERIFY_KEY },
  }),
  { flag: "wx" },
);
