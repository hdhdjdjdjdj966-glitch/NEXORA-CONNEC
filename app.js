// NEXORA CONNECT — honest prototype interactions; no simulated monitoring data.
const rows = document.getElementById("integrationRows");
const activityList = document.getElementById("activityList");
const modal = document.getElementById("modalBackdrop");
const form = document.getElementById("integrationForm");
const toast = document.getElementById("toast");
let toastTimer;
function renderEmptyState(){
  rows.innerHTML = "<tr><td colspan='5' style='text-align:center;padding:24px;color:#8b9ab0'>No integrations saved yet. Sign in and add your first connector.</td></tr>";
  activityList.innerHTML = "<div class='activity-item'><span class='activity-icon'>i</span><div class='activity-copy'><b>No events recorded yet</b><p>Events will appear after monitoring checks are implemented.</p></div></div>";
  document.getElementById("metricTotal").textContent="00";
  document.getElementById("metricHealthy").textContent="00";
  document.getElementById("metricAlerts").textContent="00";
}
function showToast(message){
  toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);
}
function openModal(){modal.classList.remove("hidden");setTimeout(()=>document.getElementById("integrationName").focus(),50);}
function closeModal(){modal.classList.add("hidden");form.reset();}
function showPage(page){
  const overview=page==="overview";
  document.getElementById("overviewPage").classList.toggle("hidden",!overview);
  document.getElementById("genericPage").classList.toggle("hidden",overview);
  document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.page===page));
  const titles={
    integrations:["Integrations","Manage your saved connector records.","Your integrations"],
    events:["Events","Review events recorded in your workspace.","No events yet"],
    permissions:["Permissions","Review access mappings for your connectors.","No permission mappings yet"],
    audit:["Audit log","Review recorded workspace changes.","No audit entries yet"]
  };
  const info=titles[page]||titles.integrations;
  document.getElementById("genericTitle").textContent=info[0];
  document.getElementById("genericSubtitle").textContent=info[1];
  document.getElementById("genericEmptyTitle").textContent=info[2];
  document.getElementById("genericEmptyText").textContent="This section is not implemented yet. No live monitoring or permission analysis is running.";
  document.getElementById("breadcrumbCurrent").textContent=overview?"Overview":info[0];
  document.getElementById("sidebar").classList.remove("open");
}
document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",event=>{event.preventDefault();showPage(link.dataset.page);}));
document.querySelectorAll("[data-go]").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.go)));
document.getElementById("addIntegrationBtn").addEventListener("click",openModal);
document.getElementById("genericAddBtn").addEventListener("click",openModal);
document.getElementById("closeModal").addEventListener("click",closeModal);
document.getElementById("cancelModal").addEventListener("click",closeModal);
modal.addEventListener("click",event=>{if(event.target===modal)closeModal();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeModal();});
form.addEventListener("submit",event=>{
  event.preventDefault();showToast("Sign in to save an integration.");
  document.getElementById("nxAuthBackdrop").classList.add("open");
});
document.getElementById("dismissBanner").addEventListener("click",()=>document.querySelector(".demo-banner").classList.add("hidden"));
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("guideLink").addEventListener("click",event=>{event.preventDefault();showToast("Guide: sign in, then save a connector record. Monitoring setup is coming next.");});
renderEmptyState();
