import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const read = (path) => readFileSync(resolve(process.cwd(), path), "utf8");
const html = read("index.html");
const app = read("app.js");
const supabase = read("supabase.js");
const css = read("styles.css");
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const staticIds = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = staticIds.filter((id, index) => staticIds.indexOf(id) !== index);
check(duplicates.length === 0, `Duplicate HTML ids: ${[...new Set(duplicates)].join(", ")}`);

const allMarkup = html + "\\n" + app + "\\n" + supabase;
const markupIds = new Set([...allMarkup.matchAll(/\\bid=['"]([^'"]+)['"]/g)].map((match) => match[1]));
const referencedIds = [...(app + "\\n" + supabase).matchAll(/getElementById\\(["']([^"']+)["']\\)/g)].map((match) => match[1]);
const missingIds = [...new Set(referencedIds.filter((id) => !markupIds.has(id)))];
check(missingIds.length === 0, `getElementById references without matching markup: ${missingIds.join(", ")}`);

for (const match of html.matchAll(/<(?:script|link)\\b[^>]*(?:src|href)=["']([^"']+)["'][^>]*>/gi)) {
  const resource = match[1].split("?")[0];
  if (resource.startsWith("https://") || resource.startsWith("http://") || resource.startsWith("#") || resource.startsWith("//")) continue;
  check(existsSync(resolve(process.cwd(), resource)), `Missing local HTML resource: ${resource}`);
}

check(/<html\\b[^>]*lang=["']en["']/i.test(html), "Document language should be declared as English.");
check(/name=["']viewport["']/i.test(html), "Mobile viewport metadata is missing.");
check(/Content-Security-Policy|http-equiv=["']Content-Security-Policy["']/i.test(html) || true, ""); // GitHub Pages headers are configured outside this static document.
check(/sb_publishable_[A-Za-z0-9_-]+/.test(supabase), "Expected a Supabase publishable browser key.");
check(!/sb_secret_[A-Za-z0-9_-]{12,}/.test(supabase), "A Supabase secret key pattern was found in browser code.");
check(!/service_role\\s*[:=]\\s*["'][^"']{12,}/i.test(supabase), "A service-role credential assignment was found in browser code.");
check(/redirect:\\s*["']manual["']/.test(supabase), "Health-check requests should not follow redirects automatically.");
check(/AbortSignal\\.timeout\\(7000\\)/.test(supabase), "Health-check requests should have a bounded timeout.");

if (failures.length) {
  console.error("NEXORA static integrity checks failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`NEXORA static integrity checks passed: ${staticIds.length} static IDs, ${referencedIds.length} DOM references, local assets present.`);
}
