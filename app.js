// NEXORA CONNECT — honest prototype interactions; no simulated monitoring data.
const rows=document.getElementById("integrationRows");
const activityList=document.getElementById("activityList");
const modal=document.getElementById("modalBackdrop");
const form=document.getElementById("integrationForm");
const toast=document.getElementById("toast");
let toastTimer;
function renderEmptyState(){
  rows.innerHTML="<tr><td colspan='6' style='text-align:center;padding:24px;color:#8b9ab0'>No integrations saved yet. Sign in and add your first connector.</td></tr>";
  activityList.innerHTML="<div class='activity-item'><span class='activity-icon'>i</span><div class='activity-copy'><b>No events recorded yet</b><p>Events will appear after monitoring checks are implemented.</p></div></div>";
  document.getElementById("metricTotal").textContent="00";
  document.getElementById("metricHealthy").textContent="00";
  document.getElementById("metricAlerts").textContent="00";
}
function showToast(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);}
function openModal(){modal.classList.remove("hidden");setTimeout(()=>document.getElementById("integrationName").focus(),50);}
function closeModal(){modal.classList.add("hidden");form.reset();document.getElementById("integrationId").value="";document.getElementById("modalTitle").textContent="Add integration";document.querySelector("#integrationForm button[type=submit]").textContent="Save integration";}
function showPage(page){
  const overview=page==="overview";
  document.getElementById("overviewPage").classList.toggle("hidden",!overview);
  document.getElementById("genericPage").classList.toggle("hidden",overview);
  document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.page===page));
  const titles={integrations:["Integrations","Manage your saved connector records."],tests:["API Tests","Review HEAD-based response metadata checks and run a check again."],security:["Security review","Review integration configuration and setup risks."],events:["Events","Review events recorded in your workspace."],alerts:["Alerts","Review open and resolved monitoring alerts."],permissions:["Permissions","Review access scope, data classification, risk, expiry, and approval status."],schema:["Schema Lab","Validate sample JSON responses against a JSON Schema locally in this browser."],audit:["Audit log","Review audit records available to your account."]};
  const info=titles[page]||titles.integrations;
  document.getElementById("genericTitle").textContent=info[0];
  document.getElementById("genericAddBtn").classList.toggle("hidden",page==="alerts"||page==="security"||page==="schema");
  document.getElementById("genericSubtitle").textContent=info[1];
  document.getElementById("breadcrumbCurrent").textContent=overview?"Overview":info[0];
  document.getElementById("sidebar").classList.remove("open");
  if(!overview&&window.nxRenderDataPage)window.nxRenderDataPage(page);
}
document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",event=>{event.preventDefault();showPage(link.dataset.page);}));
document.querySelectorAll("[data-go]").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.go)));
document.getElementById("addIntegrationBtn").addEventListener("click",openModal);
document.getElementById("refreshDashboardBtn").addEventListener("click",async()=>{const button=document.getElementById("refreshDashboardBtn");button.disabled=true;button.textContent="Refreshing…";try{if(window.nxRefreshDashboard)await window.nxRefreshDashboard();showToast("Dashboard data refreshed.");}catch(error){showToast(error.message||"Refresh failed.");}finally{button.disabled=false;button.textContent="↻ Refresh data";}});
document.getElementById("genericAddBtn").addEventListener("click",openModal);
document.getElementById("closeModal").addEventListener("click",closeModal);
document.getElementById("cancelModal").addEventListener("click",closeModal);
modal.addEventListener("click",event=>{if(event.target===modal)closeModal();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeModal();});
form.addEventListener("submit",event=>{event.preventDefault();showToast("Sign in to save an integration.");document.getElementById("nxAuthBackdrop").classList.add("open");});
document.getElementById("dismissBanner").addEventListener("click",()=>document.querySelector(".demo-banner").classList.add("hidden"));
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("guideLink").addEventListener("click",event=>{event.preventDefault();showToast("Sign in, add a public HTTPS health endpoint, then enable scheduled monitoring.");});
renderEmptyState();
