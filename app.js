const integrations = [
  {name:"OpenAI API",type:"Agent IA",initial:"O",tone:"blue",status:"ok",statusText:"Operational",checked:"2 min ago",events:"642"},
  {name:"HubSpot CRM",type:"CRM",initial:"H",tone:"orange",status:"ok",statusText:"Operational",checked:"5 min ago",events:"318"},
  {name:"Make Automations",type:"Automatisation",initial:"M",tone:"purple",status:"warn",statusText:"Warning",checked:"8 min ago",events:"204"},
  {name:"PostgreSQL",type:"Base de données",initial:"P",tone:"green",status:"ok",statusText:"Operational",checked:"12 min ago",events:"120"}
];
const activities = [
  {icon:"✓",kind:"",title:"Check completed",desc:"OpenAI API — simulated response received successfully.",time:"2 min ago"},
  {icon:"!",kind:"warning",title:"Warning detected",desc:"Make Automations — latency above the sample threshold.",time:"8 min ago"},
  {icon:"↻",kind:"",title:"Sync completed",desc:"HubSpot CRM — 18 sample events processed.",time:"21 min ago"}
];
const rows = document.getElementById("integrationRows");
const activityList = document.getElementById("activityList");
const modal = document.getElementById("modalBackdrop");
const form = document.getElementById("integrationForm");
const toast = document.getElementById("toast");
let toastTimer;

function renderIntegrations(){
  rows.innerHTML = integrations.map((item,index)=>`
    <tr>
      <td><div class="service-cell"><span class="service-logo ${item.tone}">${escapeHTML(item.initial)}</span><span>${escapeHTML(item.name)}</span></div></td>
      <td><span class="status ${item.status}">${item.statusText}</span></td>
      <td>${item.checked}</td><td>${item.events}</td>
      <td><button class="row-menu" data-row="${index}" aria-label="Détails de ${escapeHTML(item.name)}">•••</button></td>
    </tr>`).join("");
  const healthy=integrations.filter(x=>x.status==="ok").length;
  document.getElementById("metricTotal").textContent=String(integrations.length).padStart(2,"0");
  document.getElementById("metricHealthy").textContent=String(healthy).padStart(2,"0");
  document.getElementById("metricAlerts").textContent=String(integrations.length-healthy).padStart(2,"0");
}
function renderActivities(){
  activityList.innerHTML=activities.map(item=>`
    <div class="activity-item"><span class="activity-icon ${item.kind}">${item.icon}</span><div class="activity-copy"><b>${escapeHTML(item.title)}</b><p>${escapeHTML(item.desc)}</p></div><span class="activity-time">${item.time}</span></div>`).join("");
}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
function showToast(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);}
function openModal(){modal.classList.remove("hidden");setTimeout(()=>document.getElementById("integrationName").focus(),50);}
function closeModal(){modal.classList.add("hidden");form.reset();}
function showPage(page){
  const overview=page==="overview";
  document.getElementById("overviewPage").classList.toggle("hidden",!overview);
  document.getElementById("genericPage").classList.toggle("hidden",overview);
  document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.page===page));
  const titles={integrations:["Intégrations","Manage your workspace connectors.","Your integrations"],events:["Événements","Review sample events and alerts.","Event stream"],permissions:["Permissions","View the access associated with your connectors.","Permission mapping"],audit:["Journal d'audit","Track changes made in your workspace.","Journal d'audit"]};
  const info=titles[page]||titles.integrations;
  document.getElementById("genericTitle").textContent=info[0];
  document.getElementById("genericSubtitle").textContent=info[1];
  document.getElementById("genericEmptyTitle").textContent=info[2];
  document.getElementById("breadcrumbCurrent").textContent=overview?"Vue d'ensemble":info[0];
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
  event.preventDefault();
  const name=document.getElementById("integrationName").value.trim();
  const type=document.getElementById("integrationType").value;
  if(!name)return;
  const initials=name.slice(0,1).toUpperCase();
  integrations.push({name,type,initial:initials,tone:"blue",status:"off",statusText:"Not connected",checked:"Jamais",events:"0"});
  activities.unshift({icon:"＋",kind:"",title:"Connector added to demo",desc:name+" — no real connection was established.",time:"Just now"});
  renderIntegrations();renderActivities();closeModal();showPage("overview");
  showToast("Integration added to demo mode.");
});
document.getElementById("dismissBanner").addEventListener("click",()=>document.querySelector(".demo-banner").remove());
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("guideLink").addEventListener("click",event=>{event.preventDefault();showToast("Demo guide: add a sample connector to explore the interface.");});
rows.addEventListener("click",event=>{const button=event.target.closest("[data-row]");if(!button)return;const item=integrations[Number(button.dataset.row)];showToast(item.name+" — "+item.statusText+" (sample data).");});
renderIntegrations();renderActivities();