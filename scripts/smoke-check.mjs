import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const read = (path) => readFileSync(resolve(process.cwd(), path), "utf8");
const html = read("index.html");
const app = read("app.js");
const supabase = read("supabase.js");
const css = read("styles.css");
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const staticIds = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = staticIds.filter((id, index) => staticIds.indexOf(id) !== index);
check(duplicates.length === 0, "Duplicate HTML ids: " + [...new Set(duplicates)].join(", "));

const allMarkup = html + "\n" + app + "\n" + supabase;
const markupIds = new Set([...allMarkup.matchAll(/\bid=['"]([^'"]+)['"]/g)].map((match) => match[1]));
const referencedIds = [...(app + "\n" + supabase).matchAll(/getElementById\(["']([^"']+)["']\)/g)].map((match) => match[1]);
const missingIds = [...new Set(referencedIds.filter((id) => !markupIds.has(id)))];
check(missingIds.length === 0, "getElementById references without matching markup: " + missingIds.join(", "));

for (const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["'][^>]*>/gi)) {
  const resource = match[1].split("?")[0];
  if (resource.startsWith("https://") || resource.startsWith("http://") || resource.startsWith("#") || resource.startsWith("//")) continue;
  check(existsSync(resolve(process.cwd(), resource)), "Missing local HTML resource: " + resource);
}

check(/<html\b[^>]*lang=["']en["']/i.test(html), "Document language should be declared as English.");
check(/name=["']viewport["']/i.test(html), "Mobile viewport metadata is missing.");
check(/id=["\']modalBackdrop["\'][^>]*role=["\']dialog["\'][^>]*aria-modal=["\']true["\'][^>]*aria-labelledby=["\']modalTitle["\']/.test(html), "Integration dialog is missing accessible dialog semantics.");
check(/id=["\']nxAuthBackdrop["\'][^>]*>\s*<section[^>]*role=["\']dialog["\'][^>]*aria-modal=["\']true["\'][^>]*aria-labelledby=["\']nxAuthTitle["\']/.test(html), "Authentication dialog is missing accessible dialog semantics.");
check(/id=["\']mobileMenu["\'][^>]*aria-controls=["\']sidebar["\'][^>]*aria-expanded=["\']false["\']/.test(html), "Mobile navigation toggle is missing its initial expanded state and controlled region.");
check(/event.key===["\']Tab["\']/.test(app) && /modalReturnFocus/.test(app), "Integration dialog keyboard focus handling is missing.");
check(/modalReturnFocus=document\.activeElement/.test(supabase) && /getElementById\(["\']integrationName["\']\)\.focus\(\)/.test(supabase), "Editing an integration should preserve the opener focus and focus the integration name field.");
check(/event.key!==["\']Tab["\']/.test(supabase) && /nxAuthReturnFocus/.test(supabase), "Authentication dialog keyboard focus handling is missing.");
check(/let nxRefreshPromise = null/.test(supabase) && /if\(nxRefreshPromise\)return nxRefreshPromise/.test(supabase), "Authentication refresh requests are not deduplicated.");
check(/nxSession\.refresh_token!==refreshToken/.test(supabase), "Session refresh does not guard against overwriting a newer or signed-out session.");
check(/sb_publishable_[A-Za-z0-9_-]+/.test(supabase), "Expected a Supabase publishable browser key.");
check(!/sb_secret_[A-Za-z0-9_-]{12,}/.test(supabase), "A Supabase secret key pattern was found in browser code.");
check(!/service_role\s*[:=]\s*["'][^"']{12,}/i.test(supabase), "A service-role credential assignment was found in browser code.");


check(/function nxEscape\(s\)/.test(supabase) && /&#39;/.test(supabase) && /&quot;/.test(supabase), "Database-backed HTML output must use a five-character HTML escaping helper.");
check(/nxEscape\(value==null\?"—":typeof value==="object"\?JSON\.stringify\(value\):value\)/.test(supabase), "Workspace table cells must HTML-escape values returned by the database.");
check(/nxEscape\(row\.integration_id\)/.test(supabase) && /nxEscape\(row\.id\)/.test(supabase), "Dynamic action identifiers must be escaped before insertion into HTML attributes.");
check(/document\.addEventListener\("submit",async e=>\{[\s\S]*?e\.target\.id!=="integrationForm"[\s\S]*?e\.stopImmediatePropagation\(\)[\s\S]*?\},true\);/.test(supabase), "Integration form persistence must intercept submit in capture phase before the demo-only handler.");
check(/if\(!nxSession\)\{nxShow\("Sign in first to save an integration\."\);nxOpen\(\);return;\}/.test(supabase), "Integration submission must require an authenticated session before writing.");
check(/event\.key==="Escape"/.test(supabase) && /event\.key!=="Tab"/.test(supabase), "Authentication dialog must support Escape and keyboard focus containment.");


check(/No recurring charge is active/.test(app), "Billing center must clearly state that no paid subscription is active.");
check(/Plan preview only/.test(app) && /nx_billing_plan_preview/.test(app), "Plan selection must remain a local preview and must not activate billing.");
check(/No invoices yet/.test(app) && /no paid transactions/i.test(app), "Billing history must not fabricate invoices or payment records.");
check(/Checkout is not configured/.test(app) && /Payment collection is disabled/.test(app), "Live checkout and payment collection must remain disabled in the prototype.");
check(!/<input[^>]*(?:card|cvc|cvv|iban)/i.test(html + app), "The frontend must not collect raw payment card or bank details.");
check(/nx-billing-plan-grid/.test(css) && /nx-billing-stat-grid/.test(css), "Billing center responsive layout styles are missing.");


check(/data-plan-preview=[^>]*aria-pressed=/.test(app), "Plan preview controls must expose their selected state to assistive technology.");
check(/setAttribute\("aria-pressed",active\?"true":"false"\)/.test(app), "Plan preview selected state must update accessibly after interaction.");
check(/id='nxBillingFeedback' role='status' aria-live='polite'/.test(app), "Billing preview feedback must be announced politely to assistive technology.");
check(/if\(plans\.some\(plan=>plan\.id===saved\)\)preview=saved/.test(app), "Unrecognized local plan-preview values must never be trusted.");
check(!/stripe\.com|paddle\.com|checkout\.sessions|payment_intent|createSubscription/i.test(app), "The static billing prototype must not initiate real payment flows.");


check(/const endpoint=new URL\(item\.base_url\)/.test(supabase), "Security review must parse saved endpoint URLs before evaluating them.");
check(/endpoint\.protocol!==["']https:["']/.test(supabase), "Security review must flag endpoints that do not use HTTPS.");
check(/endpoint\.username\|\|endpoint\.password/.test(supabase), "Security review must flag embedded endpoint credentials.");
check(/hostname===["']localhost["']/.test(supabase) && /endsWith\(["']\.internal["']\)/.test(supabase), "Security review must flag local and internal hostnames.");
check(/hostname\.includes\(["']:["']\)/.test(supabase) && /IPv4|IP address/.test(supabase), "Security review must identify literal IP-address endpoints.");
check(/owner_id:nxSession\.user\.id/.test(supabase) && /Authorization:["']Bearer /.test(supabase), "New integration records must be scoped to the signed-in user and sent with the session bearer token.");
check(/window\.matchMedia\(["']\(max-width: 700px\)["']\)/.test(app) && /aria-expanded/.test(app), "Mobile navigation must expose and update its expanded state.");
check(/@media[^{}]*max-width\s*:\s*700px/i.test(css), "Styles must include a narrow-screen layout breakpoint.");


check(supabase.includes("function nxValidateEndpoint(value)"), "Integration endpoint validation must run before saving.");
check(supabase.includes('endpoint.protocol!=="https:"') && supabase.includes("endpoint.username||endpoint.password"), "Endpoint validation must require HTTPS and reject embedded credentials.");
check(supabase.includes("endpoint.search||endpoint.hash"), "Endpoint validation must reject query strings and fragments that can contain secrets.");
check(supabase.includes('endpoint.port!=="443"'), "Endpoint validation must reject non-standard ports.");
check(supabase.includes('hostname==="localhost"') && supabase.includes('hostname.endsWith(".internal")'), "Endpoint validation must reject local and internal hostnames.");
check(supabase.includes("nxValidateEndpoint(endpointInput)"), "The integration form must validate the endpoint before sending its save request.");
check(/try\{\s*const baseUrl=nxValidateEndpoint\(endpointInput\)/.test(supabase), "Invalid endpoint errors must be caught by the integration form handler.");

if (failures.length) {
  console.error("NEXORA static integrity checks failed:");
  for (const failure of failures) console.error("- " + failure);
  process.exitCode = 1;
} else {
  console.log("NEXORA static integrity checks passed: " + staticIds.length + " static IDs, " + referencedIds.length + " DOM references, local assets present.");
}
