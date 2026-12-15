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

const oauthSource = await readFile(new URL("../../supabase/functions/provider-oauth/index.ts", import.meta.url), "utf8");
assert.match(oauthSource, /method:\s*"DELETE"[\s\S]*?Prefer:\s*"return=representation"/, "OAuth state must be consumed with a representation-returning atomic delete");
assert.match(oauthSource, /if\s*\(!saved\)\s*return redirect\("error", provider, "state_expired_or_invalid"\)/, "OAuth code exchange must stop when another callback already consumed the state");

const notificationSource = await readFile(new URL("../../supabase/functions/notification-dispatch/index.ts", import.meta.url), "utf8");
assert.match(notificationSource, /async function verifiedAccountEmail\(ownerId: string\)/, "Email delivery must resolve the account email server-side");
assert.match(notificationSource, /user\.email_confirmed_at/, "Email delivery must require a confirmed account email");
assert.match(notificationSource, /preferences\.email_address\.trim\(\)\.toLowerCase\(\) !== verifiedEmail\.trim\(\)\.toLowerCase\(\)/, "Email delivery must reject an address that differs from the verified account email");
assert.match(notificationSource, /to:\s*\[verifiedEmail\]/, "Email delivery must target only the verified account email");
assert.match(notificationSource, /req\.headers\.get\("Authorization"\) !== "Bearer " \+ SERVICE_KEY/, "Internal alert dispatch must require the service-role bearer token");
assert.match(notificationSource, /async function logicalDeliveryId\(/, "Alert deliveries must derive a stable logical idempotency key");
assert.match(notificationSource, /crypto\.subtle\.digest\("SHA-256", material\)/, "Alert idempotency keys must be derived with a cryptographic digest");
assert.match(notificationSource, /digest\[6\] = \(digest\[6\] & 0x0f\) \| 0x80/, "SHA-256-derived delivery keys must use the application-defined UUIDv8 version");
assert.match(notificationSource, /Prefer: "resolution=ignore-duplicates,return=representation"/, "Only one concurrent worker may claim a logical alert delivery");
assert.match(notificationSource, /if \(!reservation\.claimed\)[\s\S]*?continue;/, "A duplicate dispatch must not contact the external provider");
assert.match(notificationSource, /reserveDelivery\(ownerId, alertId, channel, eventType\)[\s\S]*?retrySend\(/, "The delivery reservation must be created before provider send attempts");
assert.match(notificationSource, /method: "PATCH"[\s\S]*?status: result\.status/, "The claimed delivery record must be finalized with the provider outcome");
assert.match(notificationSource, /const user = await userFromRequest\(req\)/, "User-triggered test notifications must authenticate the caller");
assert.match(notificationSource, /async function reconcileStaleNotifications\(\)/, "Abandoned notification reservations must be surfaced for operator review");
assert.match(notificationSource, /flagged_for_manual_review/, "Notification reconciliation must report stale reservations flagged for manual review");
assert.match(notificationSource, /action === "reconcile"/, "Notification reconciliation must be restricted to the internal service-role action");

const monitorSource = await readFile(new URL("../../supabase/functions/monitor-integrations/index.ts", import.meta.url), "utf8");
assert.match(monitorSource, /verify_nexora_monitor_token/, "Scheduled monitoring must verify its dedicated monitor token");
assert.ok(monitorSource.includes('JSON.stringify({action:"reconcile"})'), "Scheduled monitoring must invoke notification reservation reconciliation");
assert.match(monitorSource, /redirect:\s*"manual"/, "Monitoring must not automatically follow redirects to unvalidated destinations");
assert.match(monitorSource, /async function validateHost\(host:string\)/, "Monitoring must validate destination hostnames before outbound requests");
assert.match(monitorSource, /Deno\.resolveDns\(normalized,"A"\),Deno\.resolveDns\(normalized,"AAAA"\)/, "Monitoring must inspect both IPv4 and IPv6 DNS answers");
assert.ok(monitorSource.includes('ips.some(ip=>ip.includes(":")?!publicV6(ip):!publicV4(ip))'), "Monitoring must reject any DNS answer outside permitted public ranges");
assert.match(monitorSource, /u\.protocol!==\"https:\"\|\|u\.username\|\|u\.password\|\|\(u\.port&&u\.port!==\"443\"\)/, "Monitoring must reject non-HTTPS URLs, embedded credentials, and nonstandard ports");
assert.match(monitorSource, /AbortSignal\.timeout\(7000\)/, "Monitoring requests must have a bounded timeout");
assert.match(monitorSource, /if\(a===0\|\|a===10\|\|a===127\|\|a>=224\)return false/, "Monitoring must reject IPv4 unspecified, private, loopback, multicast, and reserved ranges");
assert.match(monitorSource, /if\(a===169&&b===254\)return false/, "Monitoring must reject IPv4 link-local destinations");
assert.match(monitorSource, /if\(a===172&&b>=16&&b<=31\)return false/, "Monitoring must reject the IPv4 private 172.16/12 range");
assert.match(monitorSource, /if\(a===192&&b===168\)return false/, "Monitoring must reject the IPv4 private 192.168/16 range");
assert.match(monitorSource, /if\(first<0x2000\|\|first>0x3fff\)return false/, "Monitoring must allow only IPv6 global-unicast space");
assert.match(monitorSource, /if\(first===0x2001&&\(second<=0x01ff\|\|second===0x0db8\)\)return false/, "Monitoring must reject IPv6 special-use and documentation ranges");
assert.match(monitorSource, /fetch\(u,\{method:\"HEAD\",redirect:\"manual\",signal:AbortSignal\.timeout\(7000\)/, "Monitoring must use bounded HEAD requests without following redirects");


assert.match(oauthSource, /const stateHash = await sha256\(state\)/, "OAuth callbacks must hash returned state before lookup");
assert.match(oauthSource, /const state = provider \+ "\." \+ randomToken\(32\)/, "OAuth state must carry the selected provider without depending on callback query preservation");
assert.match(oauthSource, /const stateProvider = stateSegments\.length === 2 \? stateSegments\[0\] : ""/, "OAuth callback must recover provider identity from the returned state");
assert.match(oauthSource, /stateSegments\[0\] !== providerValue/, "OAuth callback must reject a provider identifier that conflicts with the returned state");
assert.match(oauthSource, /code_challenge_method", "S256"/, "Salesforce authorization must use PKCE S256");
assert.ok(oauthSource.includes('salesforceBase !== "https://login.salesforce.com" && salesforceBase !== "https://test.salesforce.com"'), "Salesforce auth endpoints must be restricted to the production and sandbox hosts");
assert.ok(oauthSource.includes('authorizeUrl: salesforceBase + "/services/oauth2/authorize"'), "Salesforce authorization must use the selected allowlisted environment");
assert.ok(oauthSource.includes('tokenUrl: salesforceBase + "/services/oauth2/token"'), "Salesforce token exchange must use the same selected environment");
assert.ok(oauthSource.includes('https://api.hubspot.com/oauth/2026-03/token'), "HubSpot token exchange and refresh must use the supported date-versioned OAuth endpoint");
assert.match(oauthSource, /encryptSecret\(verifier\)/, "The Salesforce PKCE verifier must be encrypted before persistence");
assert.match(oauthSource, /form\.set\("code_verifier", await decryptSecret\(/, "Salesforce token exchange must submit the decrypted PKCE verifier");
assert.ok(oauthSource.includes('"&state_hash=eq." + encodeURIComponent(candidate.state_hash)'), "OAuth state deletion must consume the exact one-time state row");

const frontendConfig = await readFile(new URL("../../supabase.js", import.meta.url), "utf8");
const appSource = await readFile(new URL("../../app.js", import.meta.url), "utf8");
assert.ok(appSource.includes("allowed.hosts.includes(authorizationUrl.hostname)"), "OAuth browser redirects must match the selected provider host allowlist");
assert.ok(appSource.includes('authorizationUrl.protocol !== "https:"'), "OAuth browser redirects must require HTTPS");
assert.ok(appSource.includes('authorizationUrl.port && authorizationUrl.port !== "443"'), "OAuth browser redirects must reject non-standard ports");
const notificationFunction = await readFile(new URL("../../supabase/functions/notification-dispatch/index.ts", import.meta.url), "utf8");
for (const [file, source] of [["supabase.js", frontendConfig], ["provider-oauth", oauthSource], ["notification-dispatch", notificationFunction]]) {
  assert.ok(!source.includes("hdhdjdjdjdj966-glitch"), file + " must not retain the old GitHub Pages owner");
}
assert.ok(frontendConfig.includes("https://rhvx13.github.io/NEXORA-CONNECT/"), "Auth redirects must use the renamed GitHub Pages origin");
assert.ok(oauthSource.includes('"Access-Control-Allow-Origin": "https://rhvx13.github.io"'), "OAuth CORS must allow only the renamed GitHub Pages origin");
assert.ok(notificationFunction.includes('"Access-Control-Allow-Origin": "https://rhvx13.github.io"'), "Notification CORS must allow only the renamed GitHub Pages origin");

console.log("Server security regression checks passed: OAuth state consumption, verified-email delivery, authenticated dispatch, and monitor token/redirect guards.");
