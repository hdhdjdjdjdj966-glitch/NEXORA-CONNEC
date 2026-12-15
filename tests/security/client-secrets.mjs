import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const frontendFiles = ["index.html", "app.js", "supabase.js", "styles.css"];
const forbiddenPatterns = [
  ["Supabase service-role key", /SUPABASE_SERVICE_ROLE_KEY/i],
  ["Slack OAuth client secret", /SLACK_CLIENT_SECRET/i],
  ["HubSpot OAuth client secret", /HUBSPOT_CLIENT_SECRET/i],
  ["Salesforce OAuth client secret", /SALESFORCE_CLIENT_SECRET/i],
  ["Resend API key", /RESEND_API_KEY/i],
  ["OAuth encryption key", /NEXORA_OAUTH_ENCRYPTION_KEY/i],
  ["PEM private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i],
];

const violations = [];
for (const file of frontendFiles) {
  const source = await readFile(new URL(`../../${file}`, import.meta.url), "utf8");
  for (const [label, pattern] of forbiddenPatterns) {
    if (pattern.test(source)) violations.push(`${file}: contains a server-only secret marker (${label})`);
  }
}

assert.deepEqual(
  violations,
  [],
  `Server-only secrets must never be embedded in browser-facing files:\n${violations.join("\n")}`,
);
console.log(`Security source check passed: ${frontendFiles.length} browser-facing files contain no server-only secret markers.`);
