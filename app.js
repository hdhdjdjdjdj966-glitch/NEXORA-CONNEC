const integrations = [
  {name:"OpenAI API",type:"Agent IA",initial:"O",tone:"blue",status:"ok",statusText:"Opérationnel",checked:"Il y a 2 min",events:"642"},
  {name:"HubSpot CRM",type:"CRM",initial:"H",tone:"orange",status:"ok",statusText:"Opérationnel",checked:"Il y a 5 min",events:"318"},
  {name:"Make Automations",type:"Automatisation",initial:"M",tone:"purple",status:"warn",statusText:"Attention",checked:"Il y a 8 min",events:"204"},
  {name:"PostgreSQL",type:"Base de données",initial:"P",tone:"green",status:"ok",statusText:"Opérationnel",checked:"Il y a 12 min",events:"120"}
];
const activities = [
  {icon:"✓",kind:"",title:"Vérification terminée",desc:"OpenAI API — réponse simulée reçue avec succès.",time:"Il y a 2 min"},
  {icon:"!",kind:"warning",title:"Avertissement détecté",desc:"Make Automations — latence supérieure au seuil fictif.",time:"Il y a 8 min"},
  {icon:"↻",kind:"",title:"Synchronisation terminée",desc:"HubSpot CRM — 18 événements de démonstration traités.",time:"Il y a 21 min"}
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
  const titles={integrations:["Intégrations","Gérez les connecteurs de votre espace de travail.","Vos intégrations"],events:["Événements","Consultez les événements et alertes de démonstration.","Flux d'événements"],permissions:["Permissions","Visualisez les accès associés à vos connecteurs.","Cartographie des permissions"],audit:["Journal d'audit","Suivez les changements effectués dans votre espace.","Journal d'audit"]};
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
  integrations.push({name,type,initial:initials,tone:"blue",status:"off",statusText:"Non connecté",checked:"Jamais",events:"0"});
  activities.unshift({icon:"＋",kind:"",title:"Connecteur ajouté à la démo",desc:name+" — aucune connexion réelle n'a été établie.",time:"À l'instant"});
  renderIntegrations();renderActivities();closeModal();showPage("overview");
  showToast("Intégration ajoutée au mode démonstration.");
});
document.getElementById("dismissBanner").addEventListener("click",()=>document.querySelector(".demo-banner").remove());
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("guideLink").addEventListener("click",event=>{event.preventDefault();showToast("Guide de démonstration : ajoutez un connecteur fictif pour explorer l'interface.");});
rows.addEventListener("click",event=>{const button=event.target.closest("[data-row]");if(!button)return;const item=integrations[Number(button.dataset.row)];showToast(item.name+" — "+item.statusText+" (données fictives).");});
renderIntegrations();renderActivities();