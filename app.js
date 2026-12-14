// NEXORA CONNECT — honest prototype interactions; no simulated monitoring data.
const rows=document.getElementById("integrationRows");
const activityList=document.getElementById("activityList");
const modal=document.getElementById("modalBackdrop");
const form=document.getElementById("integrationForm");
const toast=document.getElementById("toast");
let toastTimer;
let modalReturnFocus=null;
function renderEmptyState(){
  rows.innerHTML="<tr><td colspan='6' style='text-align:center;padding:24px;color:#8b9ab0'>No integrations saved yet. Sign in and add your first connector.</td></tr>";
  activityList.innerHTML="<div class='activity-item'><span class='activity-icon'>i</span><div class='activity-copy'><b>No events recorded yet</b><p>Sign in to view activity recorded in your workspace.</p></div></div>";
  document.getElementById("metricTotal").textContent="00";
  document.getElementById("metricHealthy").textContent="00";
  document.getElementById("metricAlerts").textContent="00";
}
function showToast(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);}
function openModal(){modalReturnFocus=document.activeElement;modal.classList.remove("hidden");setTimeout(()=>document.getElementById("integrationName").focus(),50);}
function closeModal(){if(modal.classList.contains("hidden"))return;modal.classList.add("hidden");form.reset();document.getElementById("integrationId").value="";document.getElementById("modalTitle").textContent="Add integration";document.querySelector("#integrationForm button[type=submit]").textContent="Save integration";if(modalReturnFocus&&typeof modalReturnFocus.focus==="function")modalReturnFocus.focus();modalReturnFocus=null;}
function showPage(page){
  const overview=page==="overview";
  document.getElementById("overviewPage").classList.toggle("hidden",!overview);
  document.getElementById("genericPage").classList.toggle("hidden",overview);
  document.querySelectorAll(".nav-link").forEach(link=>{const current=link.dataset.page===page;link.classList.toggle("active",current);if(current)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");});
  const titles={guide:["User guide","Learn how to use the current NEXORA CONNECT prototype."],integrations:["Integrations","Manage your saved connector records."],tests:["API Tests","Review HEAD-based response metadata checks and run a check again."],security:["Security review","Review integration configuration and setup risks."],events:["Events","Review events recorded in your workspace."],alerts:["Alerts","Review open and resolved monitoring alerts."],permissions:["Permissions","Review access scope, data classification, risk, expiry, and approval status."],schema:["Schema Lab","Validate sample JSON responses against a JSON Schema locally in this browser."],audit:["Audit log","Review audit records available to your account."],connections:["External connections","Review supported provider connection readiness and OAuth requirements."],notifications:["Notifications","Manage alert preferences and review in-app notification delivery."],plans:["Plans & billing","Review workspace tiers and subscription readiness."],launch:["Security & launch","Track the remaining production-readiness requirements."]};
  const info=titles[page]||titles.integrations;
  document.getElementById("genericTitle").textContent=info[0];
  document.getElementById("genericAddBtn").classList.toggle("hidden",page==="alerts"||page==="security"||page==="schema"||["connections","notifications","plans","launch"].includes(page));
  document.getElementById("genericSubtitle").textContent=info[1];
  document.getElementById("breadcrumbCurrent").textContent=overview?"Overview":info[0];
  document.getElementById("sidebar").classList.remove("open");document.getElementById("mobileMenu").setAttribute("aria-expanded","false");
  if(!overview&&["guide","connections","notifications","plans","launch"].includes(page)){renderBusinessPage(page);}
  else if(!overview&&window.nxRenderDataPage)window.nxRenderDataPage(page);
}
document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",event=>{event.preventDefault();showPage(link.dataset.page);}));
document.addEventListener("click",event=>{const button=event.target.closest("[data-go]");if(button){event.preventDefault();showPage(button.dataset.go);}});
document.getElementById("addIntegrationBtn").addEventListener("click",openModal);
document.getElementById("refreshDashboardBtn").addEventListener("click",async()=>{const button=document.getElementById("refreshDashboardBtn");button.disabled=true;button.textContent="Refreshing…";try{if(window.nxRefreshDashboard)await window.nxRefreshDashboard();showToast("Dashboard data refreshed.");}catch(error){showToast(error.message||"Refresh failed.");}finally{button.disabled=false;button.textContent="↻ Refresh data";}});
document.getElementById("genericAddBtn").addEventListener("click",openModal);
document.getElementById("closeModal").addEventListener("click",closeModal);
document.getElementById("cancelModal").addEventListener("click",closeModal);
modal.addEventListener("click",event=>{if(event.target===modal)closeModal();});
document.addEventListener("keydown",event=>{if(!modal.classList.contains("hidden")&&event.key==="Tab"){const focusable=[...modal.querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex=\"-1\"])")].filter(el=>el.offsetParent!==null);if(focusable.length){const first=focusable[0],last=focusable[focusable.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}}if(event.key==="Escape"){closeModal();const sidebar=document.getElementById("sidebar");sidebar.classList.remove("open");document.getElementById("mobileMenu").setAttribute("aria-expanded","false");}});
form.addEventListener("submit",event=>{event.preventDefault();showToast("Sign in to save an integration.");document.getElementById("nxAuthBackdrop").classList.add("open");});
document.getElementById("dismissBanner").addEventListener("click",()=>{try{localStorage.setItem("nx_monitor_banner_dismissed","1");}catch(e){}document.querySelector(".demo-banner").classList.add("hidden");});
document.getElementById("mobileMenu").addEventListener("click",()=>{const sidebar=document.getElementById("sidebar");const button=document.getElementById("mobileMenu");const open=sidebar.classList.toggle("open");button.setAttribute("aria-expanded",String(open));});
document.addEventListener("click",event=>{const sidebar=document.getElementById("sidebar");const button=document.getElementById("mobileMenu");if(window.matchMedia("(max-width: 700px)").matches&&sidebar.classList.contains("open")&&!sidebar.contains(event.target)&&!button.contains(event.target)){sidebar.classList.remove("open");button.setAttribute("aria-expanded","false");}});
document.getElementById("guideLink").addEventListener("click",event=>{event.preventDefault();showPage("guide");});
renderEmptyState();

function renderBusinessPage(page){
 const host=document.getElementById("genericContent");if(!host)return;
 const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 if(page==="guide"){
  host.innerHTML="<div class='nx-launch-intro'><b>Welcome to NEXORA CONNECT</b><p>This workspace stores integration records and monitors public HTTPS health endpoints. It is an early-stage prototype, not a fully connected third-party integration platform.</p></div><div class='nx-settings-list'><article class='nx-provider-card'><h3>1. Create an account</h3><p>Use Sign in, choose Create account, enter an email address you control, and confirm it if requested.</p></article><article class='nx-provider-card'><h3>2. Add an integration</h3><p>Choose Add integration, enter a service name, and optionally provide a public HTTPS health endpoint that you own or are authorized to monitor. Never enter passwords, API keys, or private URLs.</p></article><article class='nx-provider-card'><h3>3. Enable monitoring</h3><p>Enable scheduled monitoring only when a suitable endpoint is supplied. Checks use HEAD requests and record status and latency; they do not inspect response bodies or validate JSON schemas.</p></article><article class='nx-provider-card'><h3>4. Review results</h3><p>Use Integrations, API Tests, Events, and Alerts to review saved records and recorded monitoring results. Alerts are currently in-app only.</p></article><article class='nx-provider-card'><h3>5. Understand current limits</h3><p>External OAuth, Slack/email/webhook delivery, and payment checkout are not active. Permission mappings are governance notes, not permissions enforced at third-party services. The Security Review page is not a penetration test.</p></article></div><div class='nx-launch-note'><b>More documentation</b><p><a href='docs/USER_GUIDE.md' target='_blank' rel='noopener'>Open the full user guide</a> · <a href='docs/RELEASE_TEST_CHECKLIST.md' target='_blank' rel='noopener'>Open the release test checklist</a> · <a href='docs/PRODUCTION_READINESS.md' target='_blank' rel='noopener'>Open production readiness plan</a></p></div>";
  return;
 }
 if(page==="connections"){
  const providers=[["Salesforce","CRM","OAuth credentials and verified callback URL required"],["HubSpot","CRM","OAuth app registration required"],["Slack","Notifications","OAuth scopes and workspace approval required"],["Microsoft Teams","Notifications","Microsoft Entra app registration required"],["OpenAI-compatible API","AI platform","Server-side secret storage and adapter required"],["Custom REST API","Custom","Secure server-side connector adapter required"]];
  host.innerHTML="<div class='nx-launch-intro'><b>Provider connection centre</b><p>These are integration blueprints, not connected accounts. No provider credentials are stored in this browser and no external OAuth connection is claimed as active.</p></div><div class='nx-provider-grid'>"+providers.map(p=>"<article class='nx-provider-card'><div class='nx-provider-icon'>"+escapeHtml(p[0].slice(0,1))+"</div><div><h3>"+escapeHtml(p[0])+"</h3><span>"+escapeHtml(p[1])+"</span></div><p>"+escapeHtml(p[2])+"</p><small class='nx-status-pill'>Setup required</small></article>").join("")+"</div><div class='nx-launch-note'><b>Production requirement</b><p>Each provider needs a backend OAuth flow with state validation, PKCE where supported, encrypted server-side token storage, scoped permissions, refresh-token handling, disconnect/revocation, and audit events. The current GitHub Pages frontend cannot safely hold provider secrets.</p></div>";
  return;
 }
 if(page==="notifications"){
  const defaults={email:false,slack:false,webhook:false,criticalOnly:false};
  let prefs={...defaults};try{prefs={...defaults,...JSON.parse(localStorage.getItem("nx_notification_preferences")||"{}")};}catch(e){}
  const rows=[["email","Email notifications","Requires a verified email delivery provider and server-side configuration."],["slack","Slack notifications","Requires a secured Slack app connection."],["webhook","Outbound webhooks","Requires signed delivery, retries, and a secret managed server-side."],["criticalOnly","Critical alerts only","Limit future outbound delivery to critical severity."]];
  host.innerHTML="<div class='nx-launch-intro'><b>Notification preferences</b><p>In-app alerts are available. Email, Slack, and webhook delivery are not configured yet; their switches are saved as preferences only and do not send messages.</p></div><div class='nx-settings-list'>"+rows.map(([key,title,desc])=>"<label class='nx-setting-row'><span><b>"+escapeHtml(title)+"</b><small>"+escapeHtml(desc)+"</small></span><input type='checkbox' data-nx-pref='"+key+"' "+(prefs[key]?"checked":"")+"></label>").join("")+"</div><div class='nx-launch-note'><b>Delivery status</b><p id='nxNotificationStatus'>Preferences are stored in this browser only. In-app alert history remains available in the Alerts section.</p><button class='secondary-button' type='button' data-go='alerts'>Open in-app alerts</button></div>";
  host.querySelectorAll("[data-nx-pref]").forEach(input=>input.addEventListener("change",()=>{prefs[input.dataset.nxPref]=input.checked;let saved=true;try{localStorage.setItem("nx_notification_preferences",JSON.stringify(prefs));}catch(error){saved=false;console.warn("NEXORA: notification preferences remain in memory because browser storage is unavailable.",error);}const status=host.querySelector("#nxNotificationStatus");if(status)status.textContent=(saved?"Preferences saved on this device. ":"Preferences changed for this session only; browser storage is unavailable. ")+"In-app alert history remains available; outbound delivery is inactive until a provider is configured."; }));
  return;
 }
 if(page==="plans"){
  const plans=[
   {id:"free",name:"Free",label:"Current prototype tier",price:"$0",summary:"Explore the core workspace.",features:["Core dashboard and integrations","Manual API checks","Schema Lab","In-app alert history"],state:"Prototype access"},
   {id:"pro",name:"Pro",label:"Planned tier",price:"Price to be set",summary:"For teams operating more connectors.",features:["Higher monitoring capacity","Expanded API test workflows","External notification delivery","Advanced audit and governance"],state:"Not available yet"},
   {id:"team",name:"Team",label:"Planned tier",price:"Price to be set",summary:"For organizations with shared ownership.",features:["Shared team workspaces","Role-based team administration","Shared audit history","Organization-level controls"],state:"Not available yet"}
  ];
  let preview="free";
  try{const saved=localStorage.getItem("nx_billing_plan_preview");if(plans.some(plan=>plan.id===saved))preview=saved;}catch(error){}
  const featureRows=[
   ["Core dashboard","Included","Included","Included"],
   ["Manual integrations","Included","Included","Included"],
   ["Scheduled monitoring","Prototype limits","Expanded capacity planned","Team capacity planned"],
   ["API test workflows","Basic","Expanded","Expanded"],
   ["External notifications","Not connected","Planned","Planned"],
   ["Team administration","Not available","Not available","Planned"],
   ["Billing and invoices","Not connected","Not connected","Not connected"]
  ];
  host.innerHTML="<div class='nx-billing-overview'>"+
   "<div class='nx-billing-current'><div><span class='nx-billing-kicker'>CURRENT WORKSPACE TIER</span><h2>Free <span class='nx-status-pill'>Prototype</span></h2><p>Your workspace is not on a paid subscription. No recurring charge is active.</p></div><div class='nx-billing-current-value'><strong>$0</strong><span>Current amount</span></div></div>"+
   "<div class='nx-billing-stat-grid'><article><span>Subscription status</span><b>Free · no paid subscription</b></article><article><span>Payment provider</span><b>Not connected</b></article><article><span>Payment method</span><b>None stored</b></article><article><span>Next billing date</span><b>Not applicable</b></article></div>"+
   "<section class='nx-billing-section'><div class='nx-billing-section-head'><div><span class='nx-billing-kicker'>PLAN CATALOG</span><h3>Compare workspace plans</h3><p>Only the Free prototype tier is available. Pro and Team are future product plans; prices and commercial terms have not been set.</p></div></div><div class='nx-billing-plan-grid'>"+
   plans.map(plan=>"<article class='nx-billing-plan "+(plan.id==="pro"?"is-featured ":"")+(preview===plan.id?"is-preview":"")+"'><div class='nx-billing-plan-top'><span class='nx-status-pill'>"+escapeHtml(plan.label)+"</span>"+(preview===plan.id?"<span class='nx-billing-selected'>Preview selected</span>":"")+"</div><h4>"+escapeHtml(plan.name)+"</h4><div class='nx-billing-price'>"+escapeHtml(plan.price)+"</div><p>"+escapeHtml(plan.summary)+"</p><ul>"+plan.features.map(feature=>"<li>"+escapeHtml(feature)+"</li>").join("")+"</ul><div class='nx-billing-plan-foot'><span>"+escapeHtml(plan.state)+"</span><button type='button' class='secondary-button' data-plan-preview='"+plan.id+"' aria-pressed='"+(preview===plan.id?"true":"false")+"'>"+(preview===plan.id?"Selected for preview":"Preview plan")+"</button></div></article>").join("")+
   "</div><p class='nx-billing-feedback' id='nxBillingFeedback' role='status' aria-live='polite'>Plan preview only. Selecting a plan does not activate a subscription or charge an account.</p></section>"+
   "<section class='nx-billing-section'><div class='nx-billing-section-head'><div><span class='nx-billing-kicker'>PLAN COMPARISON</span><h3>Feature overview</h3></div></div><div class='table-wrap nx-billing-table-wrap'><table class='nx-billing-table'><thead><tr><th>FEATURE</th><th>FREE</th><th>PRO</th><th>TEAM</th></tr></thead><tbody>"+featureRows.map(row=>"<tr>"+row.map((cell,index)=>"<td>"+(index===0?"<b>"+escapeHtml(cell)+"</b>":escapeHtml(cell))+"</td>").join("")+"</tr>").join("")+"</tbody></table></div></section>"+
   "<section class='nx-billing-section'><div class='nx-billing-section-head'><div><span class='nx-billing-kicker'>BILLING HISTORY</span><h3>Invoices</h3><p>Invoices will appear here only after a real, verified billing transaction exists.</p></div></div><div class='nx-billing-empty'><span class='nx-billing-empty-icon'>▤</span><b>No invoices yet</b><p>There are no paid transactions or invoices associated with this prototype workspace.</p></div></section>"+
   "<section class='nx-billing-section'><div class='nx-billing-section-head'><div><span class='nx-billing-kicker'>PAYMENT CONFIGURATION</span><h3>Payment methods and checkout</h3><p>Payment collection is disabled. This page does not request or store card numbers, bank details, billing addresses, or payment credentials.</p></div></div><div class='nx-billing-locked'><span class='nx-billing-lock'>⌑</span><div><b>Checkout is not configured</b><p>A payment provider, verified business account, server-side checkout session, signed webhooks, refunds, cancellations, and tax settings must be configured and tested by an authorized adult business owner before accepting payments.</p></div><span class='nx-status-pill'>Disabled</span></div></section>"+
   "<div class='nx-billing-disclaimer'><b>Prototype notice</b><p>Plan previews are saved on this device only. They are not subscriptions, purchases, trials, invoices, or proof of payment. No money is collected and no payment processor is contacted.</p></div></div>";
  host.querySelectorAll("[data-plan-preview]").forEach(button=>button.addEventListener("click",()=>{
   const selected=button.dataset.planPreview;
   if(!plans.some(plan=>plan.id===selected))return;
   try{localStorage.setItem("nx_billing_plan_preview",selected);}catch(error){}
   host.querySelectorAll(".nx-billing-plan").forEach(card=>card.classList.toggle("is-preview",card.querySelector("[data-plan-preview]")?.dataset.planPreview===selected));
   host.querySelectorAll("[data-plan-preview]").forEach(control=>{const active=control.dataset.planPreview===selected;control.textContent=active?"Selected for preview":"Preview plan";control.setAttribute("aria-pressed",active?"true":"false");const badge=control.closest(".nx-billing-plan")?.querySelector(".nx-billing-selected");if(active&&!badge){const tag=document.createElement("span");tag.className="nx-billing-selected";tag.textContent="Preview selected";control.closest(".nx-billing-plan").querySelector(".nx-billing-plan-top").appendChild(tag);}else if(!active&&badge)badge.remove();});
   const feedback=host.querySelector("#nxBillingFeedback");if(feedback)feedback.textContent=selected==="free"?"Free plan preview selected. No subscription or charge is created.":selected.toUpperCase()+" plan preview selected. This is not an active subscription; pricing and checkout are not configured.";
  }));
  return;
 }
 if(page==="launch"){
  const checks=[["auth","Authentication and recovery flow tested on the final domain"],["oauth","At least one real provider OAuth integration implemented and security-reviewed"],["delivery","Email/webhook delivery provider configured and tested"],["billing","Business ownership, legal terms, and payment sandbox validated"],["rls","RLS and database security review completed"],["password","Enable Supabase leaked-password protection"],["extension","Review pg_net extension schema finding without breaking cron"],["monitor","Test scheduled monitoring with a real, owned HTTPS health endpoint"],["backup","Backups, recovery procedure, and incident response documented"],["privacy","Privacy policy, data retention, deletion, and consent reviewed"],["load","Load, rate-limit, and abuse tests completed"],["beta","Consenting external beta users tested and feedback documented"]];
  let done={};try{done=JSON.parse(localStorage.getItem("nx_launch_checklist")||"{}");}catch(e){}
  host.innerHTML="<div class='nx-launch-intro'><b>Production launch gate</b><p>These checks are intentionally not marked complete without evidence. Progress is saved locally on this device; checking an item is your own acknowledgement, not an automated security certification.</p><div class='nx-launch-progress'><strong>"+checks.filter(x=>done[x[0]]).length+" / "+checks.length+"</strong><span>items acknowledged</span></div></div><div class='nx-checklist'>"+checks.map(([id,label])=>"<label class='nx-check-row'><input type='checkbox' data-nx-check='"+id+"' "+(done[id]?"checked":"")+"><span>"+escapeHtml(label)+"</span></label>").join("")+"</div><div class='nx-launch-note'><b>Current known platform findings</b><p>Supabase currently reports leaked-password protection disabled and pg_net installed in the public schema. The first needs a dashboard setting change; the second requires dependency review because scheduled monitoring uses pg_net.</p><p>Do not treat this checklist as a penetration test or production certification.</p></div>";
  host.querySelectorAll("[data-nx-check]").forEach(input=>input.addEventListener("change",()=>{done[input.dataset.nxCheck]=input.checked;try{localStorage.setItem("nx_launch_checklist",JSON.stringify(done));}catch(error){console.warn("NEXORA: launch checklist changes remain in memory because browser storage is unavailable.",error);}const count=checks.filter(x=>done[x[0]]).length;const progress=host.querySelector(".nx-launch-progress strong");if(progress)progress.textContent=count+" / "+checks.length;}));
 }
}
