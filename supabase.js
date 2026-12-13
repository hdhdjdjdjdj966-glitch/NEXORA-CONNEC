// NEXORA CONNECT — Supabase Auth + persistent integrations
// The browser uses only the project's public publishable key. Never place secret/service-role keys here.
const NX_URL = "https://eedjvenirllpcwaasbjn.supabase.co";
const NX_REDIRECT_URL = "https://hdhdjdjdjdj966-glitch.github.io/NEXORA-CONNEC/";
const NX_KEY = "sb_publishable_T3tUbLp25AUuUwWO25CbOw_iw6YDWN2";
const NX_SESSION_KEY = "nexora_auth_session_v1";
let nxSession = null;
let nxMode = "signin";
function nxHeaders(token){return {apikey:NX_KEY,Authorization:"Bearer "+(token||NX_KEY),"Content-Type":"application/json"};}
function nxShow(message){const t=document.getElementById("toast");if(!t)return;t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200);}
function nxSave(session){if(session&&!session.expires_at&&session.expires_in)session.expires_at=Math.floor(Date.now()/1000)+Number(session.expires_in);nxSession=session;if(session)localStorage.setItem(NX_SESSION_KEY,JSON.stringify(session));else localStorage.removeItem(NX_SESSION_KEY);nxUpdateUI();}
function nxUpdateUI(){const signed=!!(nxSession&&nxSession.access_token);document.getElementById("nxAuthUser").textContent=signed?(nxSession.user.email||"Signed in"):"Demo mode";document.getElementById("nxSignIn").classList.toggle("hidden",signed);document.getElementById("nxSignOut").classList.toggle("hidden",!signed);if(signed){document.querySelector(".profile-row b").textContent=nxSession.user.email||"Workspace member";document.querySelector(".profile-row small").textContent="Authenticated account";document.querySelector(".environment").innerHTML="<i></i> CONNECTED TO SUPABASE";document.querySelector(".demo-banner").classList.remove("hidden");}else{document.querySelector(".profile-row b").textContent="Nexora Studio";document.querySelector(".profile-row small").textContent="Demo administrator";document.querySelector(".environment").innerHTML="<i></i> DEMO ENVIRONMENT";}}
async function nxAuth(path,body){let r;try{r=await fetch(NX_URL+"/auth/v1/"+path,{method:"POST",headers:nxHeaders(),body:JSON.stringify(body)});}catch(error){throw new Error("Cannot reach Supabase. Check your internet connection and try again.");}const d=await r.json().catch(()=>({}));if(!r.ok){const code=d.code||d.error_code||"";let message=d.msg||d.message||d.error_description||d.error||"Authentication failed";if(code==="email_not_confirmed"||message.toLowerCase().includes("email not confirmed"))message="Please confirm your email using the link sent by Supabase, then sign in.";else if(code==="invalid_credentials"||message.toLowerCase().includes("invalid login credentials"))message="Email or password is incorrect. If you have not created an account yet, choose Create account.";else if(r.status===429)message="Too many attempts. Wait a few minutes and try again.";throw new Error(message+" (HTTP "+r.status+(code?", "+code:"")+")");}return d;}
async function nxFresh(){if(!nxSession)return null;const exp=Number(nxSession.expires_at||0);if(exp&&exp*1000<Date.now()+60000){try{const d=await nxAuth("token?grant_type=refresh_token",{refresh_token:nxSession.refresh_token});nxSave(d);}catch(e){nxSave(null);throw e;}}return nxSession;}
function nxOpen(){document.getElementById("nxAuthBackdrop").classList.add("open");document.getElementById("nxAuthMessage").textContent="";}
function nxClose(){document.getElementById("nxAuthBackdrop").classList.remove("open");}
function nxSetMode(mode){nxMode=mode;const recovery=mode==="recovery";const email=document.getElementById("nxEmail");const emailLabel=document.querySelector("label[for=nxEmail]");document.getElementById("nxAuthTitle").textContent=recovery?"Set a new password":mode==="signin"?"Sign in to your workspace":"Create your workspace account";if(email){email.required=!recovery;email.disabled=recovery;email.style.display=recovery?"none":"";}if(emailLabel)emailLabel.style.display=recovery?"none":"";document.querySelector("label[for=nxPassword]").textContent=recovery?"New password":"Password";document.getElementById("nxPassword").placeholder=recovery?"Enter your new password":"At least 8 characters";document.getElementById("nxAuthSubmit").textContent=recovery?"Update password":mode==="signin"?"Sign in":"Create account";document.getElementById("nxAuthSwitch").classList.toggle("hidden",recovery);document.getElementById("nxForgotPassword").classList.toggle("hidden",recovery||mode!=="signin");document.getElementById("nxPassword").autocomplete=mode==="signin"?"current-password":"new-password";document.getElementById("nxAuthMessage").textContent="";}
async function nxLoad(){if(!nxSession||!nxSession.access_token)return;await nxFresh();const h=nxHeaders(nxSession.access_token);const r=await fetch(NX_URL+"/rest/v1/integrations?select=id,name,provider,status,base_url,created_at&order=created_at.desc",{headers:h});const data=await r.json().catch(()=>[]);if(!r.ok)throw new Error(data.message||"Could not load saved integrations. Check Data API grants and RLS.");const cr=await fetch(NX_URL+"/rest/v1/integration_checks?select=integration_id,status,checked_at,latency_ms&order=checked_at.desc&limit=100",{headers:h});const checks=cr.ok?await cr.json().catch(()=>[]):[];const latest={};for(const c of checks){if(!latest[c.integration_id])latest[c.integration_id]=c;}const body=document.getElementById("integrationRows");body.innerHTML=data.map(x=>{const c=latest[x.id];const st=c?.status||"unknown";const label=st==="healthy"?"Operational":st==="degraded"?"Degraded":st==="down"?"Down":"Not checked";const cls=st==="healthy"?"ok":st==="degraded"?"warn":st==="down"?"bad":"off";const last=c?new Date(c.checked_at).toLocaleString()+" · "+(c.latency_ms??"—")+" ms":"Not checked";const action=x.base_url?"<button class='secondary-button nx-check-integration' type='button' data-check-id='"+nxEscape(x.id)+"'>Run check</button>":"<span class='status off'>Add endpoint</span>";return "<tr><td><div class='service-cell'><span class='service-logo blue'>"+nxEscape(String(x.name||"?").slice(0,1))+"</span><span>"+nxEscape(x.name)+"</span></div></td><td><span class='status "+cls+"'>"+label+"</span></td><td>"+nxEscape(last)+"</td><td>"+(c?"1":"0")+"</td><td>"+action+" <button class='secondary-button nx-edit-integration' type='button' data-edit-id='"+nxEscape(x.id)+"'>Edit</button> <button class='nx-delete-integration secondary-button' type='button' data-id='"+nxEscape(x.id)+"'>Delete</button></td></tr>";}).join("");document.getElementById("metricTotal").textContent=String(data.length).padStart(2,"0");const latestChecks=Object.values(latest);const healthyCount=latestChecks.filter(c=>c.status==="healthy").length;const alertCount=latestChecks.filter(c=>c.status==="degraded"||c.status==="down").length;document.getElementById("metricHealthy").textContent=String(healthyCount).padStart(2,"0");document.getElementById("metricAlerts").textContent=String(alertCount).padStart(2,"0");const healthyFoot=document.querySelector("#metricHealthy")?.parentElement?.querySelector(".metric-foot span:last-child");if(healthyFoot)healthyFoot.textContent=checks.length?"Based on latest manual checks":"No checks run";const panel=document.querySelector(".health-panel");if(panel){const p=panel.querySelector(".panel-heading p");if(p)p.textContent=checks.length?"Latest manual endpoint checks":"No monitoring checks have run yet";const score=panel.querySelector(".health-score");if(score)score.innerHTML="<strong>—</strong><span class='health-change'>Manual checks only</span>";const note=panel.querySelector(".chart-note");if(note)note.innerHTML="<span>Checks run on demand. No scheduled monitoring.</span>";}const eventR=await fetch(NX_URL+"/rest/v1/integration_events?select=event_type,message,created_at,severity&order=created_at.desc&limit=6",{headers:h});const events=eventR.ok?await eventR.json():[];const list=document.getElementById("activityList");list.innerHTML=events.length?events.map(e=>"<div class='activity-item'><span class='activity-icon'>"+(e.severity==="critical"?"!":e.severity==="warning"?"⚠":"✓")+"</span><div class='activity-copy'><b>"+nxEscape(e.event_type)+"</b><p>"+nxEscape(e.message)+"</p></div><span class='activity-time'>"+new Date(e.created_at).toLocaleString()+"</span></div>").join(""):"<div class='activity-item'><span class='activity-icon'>i</span><div class='activity-copy'><b>No events recorded yet</b><p>Events will appear after a check is run.</p></div></div>";}
function nxEscape(s){return String(s==null?"":s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
document.getElementById("nxSignIn").addEventListener("click",nxOpen);
document.getElementById("nxAuthClose").addEventListener("click",nxClose);
document.getElementById("nxAuthSwitch").addEventListener("click",()=>nxSetMode(nxMode==="signin"?"signup":"signin"));
document.getElementById("nxForgotPassword").addEventListener("click",async()=>{
 const email=document.getElementById("nxEmail").value.trim();
 const msg=document.getElementById("nxAuthMessage");
 const button=document.getElementById("nxForgotPassword");
 if(!email){msg.textContent="Enter your email address first.";document.getElementById("nxEmail").focus();return;}
 button.disabled=true;msg.textContent="Requesting password reset…";
 try{
  await nxAuth("recover?redirect_to="+encodeURIComponent(NX_REDIRECT_URL),{email});
  msg.textContent="If an account exists for this email, Supabase has sent a password recovery link. Check your inbox and spam folder.";
 }catch(error){msg.textContent=error.message||"Could not request password recovery.";}
 finally{button.disabled=false;}
});

document.getElementById("nxSignOut").addEventListener("click",async()=>{try{if(nxSession)await fetch(NX_URL+"/auth/v1/logout",{method:"POST",headers:nxHeaders(nxSession.access_token)});}catch(e){}nxSave(null);location.reload();});
document.getElementById("nxAuthForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const email=document.getElementById("nxEmail").value.trim();
 const password=document.getElementById("nxPassword").value;
 const btn=document.getElementById("nxAuthSubmit");
 const msg=document.getElementById("nxAuthMessage");
 btn.disabled=true;msg.textContent="Please wait…";
 try{
  if(nxMode==="recovery"){
   if(!nxSession||!nxSession.access_token)throw new Error("The recovery link is missing or expired. Request a new password reset email.");
   let response;try{response=await fetch(NX_URL+"/auth/v1/user",{method:"PUT",headers:nxHeaders(nxSession.access_token),body:JSON.stringify({password})});}catch(error){throw new Error("Cannot reach Supabase. Check your internet connection and try again.");}
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.msg||result.message||result.error_description||"Could not update your password. Request a new reset link and try again.");
   document.getElementById("nxPassword").value="";nxSetMode("signin");msg.textContent="Password updated successfully. Sign in with your new password.";return;
  }else if(nxMode==="signup"){
   const d=await nxAuth("signup?redirect_to="+encodeURIComponent(NX_REDIRECT_URL),{email,password});
   if(d.access_token){
    nxSave(d);nxClose();nxShow("Account created. Signed in successfully.");
    try{await nxLoad();}catch(loadError){nxShow("Signed in, but workspace data could not load: "+loadError.message);}
   }else{
    msg.textContent=d.user&&Array.isArray(d.user.identities)&&d.user.identities.length===0?"An account already exists for this email. Switch to Sign in or use Forgot password.":"Account request received. Check your inbox and spam folder to confirm your email, then return here and sign in.";
   }
  }else{
   const d=await nxAuth("token?grant_type=password",{email,password});
   nxSave(d);nxClose();nxShow("Signed in successfully.");
   try{await nxLoad();}catch(loadError){nxShow("Signed in, but workspace data could not load: "+loadError.message);}
  }
 }catch(err){msg.textContent=err.message||"Authentication failed.";}
 finally{btn.disabled=false;}
});
// Intercept the existing demo form before its local-only handler so signed-in saves go to Supabase.
document.addEventListener("submit",async e=>{
 if(e.target.id!=="integrationForm")return;
 e.preventDefault();e.stopImmediatePropagation();
 if(!nxSession){nxShow("Sign in first to save an integration.");nxOpen();return;}
 const name=document.getElementById("integrationName").value.trim();
 const provider=document.getElementById("integrationType").value;
 const baseUrl=document.getElementById("integrationEndpoint").value.trim()||null;
 const id=document.getElementById("integrationId").value.trim();
 if(!name)return;
 try{
  await nxFresh();
  const editing=!!id;
  const url=NX_URL+"/rest/v1/integrations"+(editing?"?id=eq."+encodeURIComponent(id):"");
  const payload=editing?{name,provider,base_url:baseUrl}:{owner_id:nxSession.user.id,name,provider,base_url:baseUrl,environment:"development",status:"unknown"};
  const r=await fetch(url,{method:editing?"PATCH":"POST",headers:{...nxHeaders(nxSession.access_token),Prefer:"return=representation"},body:JSON.stringify(payload)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.message||d.details||"Could not save integration.");
  document.getElementById("modalBackdrop").classList.add("hidden");
  e.target.reset();document.getElementById("integrationId").value="";
  document.getElementById("modalTitle").textContent="Add integration";
  await nxLoad();
  if(document.getElementById("genericTitle").textContent==="Integrations")await nxRenderDataPage("integrations");
  document.querySelector("#integrationForm button[type=submit]").textContent="Save integration";
  nxShow(editing?"Integration updated.":"Integration saved in your Supabase database.");
 }catch(err){nxShow(err.message||"Save failed.");}
},true);
async function nxHandleAuthRedirect(){
  const params=new URLSearchParams(location.hash.startsWith("#")?location.hash.slice(1):"");
  const accessToken=params.get("access_token");
  const refreshToken=params.get("refresh_token");
  const type=params.get("type");
  if(!accessToken||!refreshToken||!["signup","magiclink","email_change","recovery"].includes(type||""))return false;
  const response=await fetch(NX_URL+"/auth/v1/user",{headers:nxHeaders(accessToken)});
  const user=await response.json().catch(()=>({}));
  if(!response.ok||!user.id)throw new Error(user.message||"Email confirmation could not be completed. Please request a new confirmation email.");
  const expiresIn=Number(params.get("expires_in")||3600);
  nxSave({access_token:accessToken,refresh_token:refreshToken,token_type:params.get("token_type")||"bearer",expires_in:expiresIn,expires_at:Math.floor(Date.now()/1000)+expiresIn,user});
  history.replaceState(null,"",location.pathname+location.search);
  if(type==="recovery"){
    nxSetMode("recovery");
    document.getElementById("nxAuthBackdrop").classList.add("open");
    document.getElementById("nxAuthMessage").textContent="Recovery link verified. Enter a new password (at least 8 characters).";
    return true;
  }
  nxShow(type==="signup"?"Email confirmed. Your account is ready.":"Your sign-in link was verified.");
  await nxLoad();
  return true;
}
document.addEventListener("DOMContentLoaded",async()=>{
  try{
    if(await nxHandleAuthRedirect())return;
    nxSession=JSON.parse(localStorage.getItem(NX_SESSION_KEY)||"null");
    if(nxSession){await nxFresh();nxUpdateUI();await nxLoad();}
    else{nxUpdateUI();}
  }catch(err){
    nxUpdateUI();
    nxShow(err.message||"Could not restore your session.");
  }
});
async function nxRenderDataPage(page){
  const host=document.getElementById("genericContent");if(!host)return;
  if(!nxSession||!nxSession.access_token){host.innerHTML="<div class='empty-state'><div class='empty-icon'>⌘</div><h2>Sign in required</h2><p>Sign in to view your private workspace records.</p><button class='secondary-button' type='button' onclick='document.getElementById(\"nxSignIn\").click()'>Sign in</button></div>";return;}
  host.innerHTML="<p class='generic-loading'>Loading workspace records…</p>";
  try{
    await nxFresh();
    const config={
      integrations:{path:"integrations?select=id,name,provider,environment,status,created_at&order=created_at.desc",title:"Saved integrations",columns:[["name","Name"],["provider","Type"],["environment","Environment"],["status","Status"],["created_at","Created"]]},
      events:{path:"integration_events?select=event_type,message,severity,created_at,integration_id&order=created_at.desc&limit=50",title:"Recorded events",columns:[["event_type","Event"],["message","Details"],["severity","Severity"],["created_at","Date"]]},
      permissions:{path:"permission_mappings?select=permission_name,access_level,review_status,created_at,integration_id&order=created_at.desc&limit=100",title:"Permission mappings",columns:[["permission_name","Permission"],["access_level","Access"],["review_status","Review status"],["created_at","Created"]]},
      audit:{path:"audit_logs?select=action,resource_type,resource_id,details,created_at&order=created_at.desc&limit=100",title:"Audit records",columns:[["action","Action"],["resource_type","Resource"],["resource_id","Resource ID"],["created_at","Date"]]}
    }[page];
    if(!config)return;
    let permissionForm="";
    if(page==="permissions"){
      const integrationsResponse=await fetch(NX_URL+"/rest/v1/integrations?select=id,name&order=name.asc",{headers:nxHeaders(nxSession.access_token)});
      const integrations=await integrationsResponse.json().catch(()=>[]);
      if(!integrationsResponse.ok)throw new Error(integrations.message||"Could not load integrations.");
      permissionForm=integrations.length
        ? "<form id='nxPermissionForm' class='nx-permission-form'><h3>Add a permission mapping</h3><label for='nxPermissionIntegration'>Integration</label><select id='nxPermissionIntegration' required>"+integrations.map(x=>"<option value='"+nxEscape(x.id)+"'>"+nxEscape(x.name)+"</option>").join("")+"</select><label for='nxPermissionName'>Permission name</label><input id='nxPermissionName' maxlength='120' required placeholder='e.g. contacts.read'><label for='nxPermissionAccess'>Access level</label><select id='nxPermissionAccess'><option value='read'>Read</option><option value='write'>Write</option><option value='admin'>Admin</option></select><label for='nxPermissionReview'>Review status</label><select id='nxPermissionReview'><option value='unreviewed'>Unreviewed</option><option value='needs_review'>Needs review</option><option value='approved'>Approved</option><option value='blocked'>Blocked</option></select><button class='primary-button' type='submit'>Save permission mapping</button><p class='nx-form-note'>Mappings are entered manually; NEXORA does not discover permissions automatically.</p></form>"
        : "<div class='nx-form-note'>Add an integration first before recording its permission mappings.</div>";
    }
    const response=await fetch(NX_URL+"/rest/v1/"+config.path,{headers:nxHeaders(nxSession.access_token)});
    const data=await response.json().catch(()=>[]);
    if(!response.ok)throw new Error(data.message||data.details||"Unable to load these records.");
    if(page==="integrations"&&data.length){const checksResponse=await fetch(NX_URL+"/rest/v1/integration_checks?select=integration_id,status,checked_at&order=checked_at.desc&limit=100",{headers:nxHeaders(nxSession.access_token)});const checkRows=checksResponse.ok?await checksResponse.json().catch(()=>[]):[];const latestChecksById={};for(const check of checkRows){if(!latestChecksById[check.integration_id])latestChecksById[check.integration_id]=check;}data.forEach(row=>{row.status=latestChecksById[row.id]?.status||"not_checked";});}
    if(!data.length){host.innerHTML=permissionForm+"<div class='empty-state'><div class='empty-icon'>⌘</div><h2>No records yet</h2><p>"+config.title+" will appear here when they are added to your workspace. No monitoring is running.</p></div>";if(page==="permissions")nxBindPermissionForm();return;}
    const headers=config.columns.map(c=>"<th>"+c[1]+"</th>").join("");
    const body=data.map(row=>"<tr>"+config.columns.map(c=>"<td>"+nxEscape(c[0]==="created_at"&&row[c[0]]?new Date(row[c[0]]).toLocaleString():c[0]==="status"?(row.status==="healthy"?"Operational":row.status==="degraded"?"Degraded":row.status==="down"?"Down":"Not checked"):typeof row[c[0]]==="object"?JSON.stringify(row[c[0]]):row[c[0]]??"—")+"</td>").join("")+"</tr>").join("");
    host.innerHTML=permissionForm+"<div class='generic-table-heading'><h2>"+config.title+"</h2><span>"+data.length+" record(s)</span></div><div class='table-wrap'><table><thead><tr>"+headers+"</tr></thead><tbody>"+body+"</tbody></table></div>";if(page==="permissions")nxBindPermissionForm();
  }catch(error){host.innerHTML="<div class='empty-state'><h2>Could not load records</h2><p>"+nxEscape(error.message||"Please try again.")+"</p><button class='secondary-button' type='button' onclick='window.nxRenderDataPage("+JSON.stringify(page)+")'>Retry</button></div>";}
}

function nxBindPermissionForm(){
  const form=document.getElementById("nxPermissionForm");
  if(!form)return;
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=form.querySelector("button[type='submit']");
    button.disabled=true;
    try{
      await nxFresh();
      const payload={
        integration_id:document.getElementById("nxPermissionIntegration").value,
        permission_name:document.getElementById("nxPermissionName").value.trim(),
        access_level:document.getElementById("nxPermissionAccess").value,
        review_status:document.getElementById("nxPermissionReview").value
      };
      if(!payload.permission_name)throw new Error("Enter a permission name.");
      const response=await fetch(NX_URL+"/rest/v1/permission_mappings",{
        method:"POST",
        headers:{...nxHeaders(nxSession.access_token),Prefer:"return=minimal"},
        body:JSON.stringify(payload)
      });
      if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.message||error.details||"Could not save permission mapping.");}
      await nxRenderDataPage("permissions");
      nxShow("Permission mapping saved.");
    }catch(error){nxShow(error.message||"Could not save permission mapping.");button.disabled=false;}
  });
}
document.addEventListener("click",async event=>{
  const button=event.target.closest(".nx-delete-integration");
  if(!button)return;
  const id=button.dataset.id;
  if(!id||!nxSession)return;
  if(!confirm("Delete this integration and its linked workspace records? An audit entry will be retained."))return;
  button.disabled=true;
  try{
    await nxFresh();
    const response=await fetch(NX_URL+"/rest/v1/integrations?id=eq."+encodeURIComponent(id),{
      method:"DELETE",headers:{...nxHeaders(nxSession.access_token),Prefer:"return=minimal"}
    });
    if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.message||error.details||"Could not delete this integration.");}
    await nxLoad();
    if(document.getElementById("genericTitle").textContent==="Integrations")await nxRenderDataPage("integrations");
    nxShow("Integration deleted. Its audit record is retained.");
  }catch(error){nxShow(error.message||"Delete failed.");button.disabled=false;}
});
window.nxRenderDataPage=nxRenderDataPage;

async function nxRunCheck(id,button){if(!nxSession)return;if(button)button.disabled=true;nxShow("Running endpoint check…");try{await nxFresh();const response=await fetch(NX_URL+"/functions/v1/run-integration-check",{method:"POST",headers:nxHeaders(nxSession.access_token),body:JSON.stringify({integration_id:id})});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Endpoint check failed.");await nxLoad();if(document.getElementById("genericTitle").textContent==="Integrations")await nxRenderDataPage("integrations");nxShow("Check "+result.status+" · "+result.latency_ms+" ms");}catch(error){nxShow(error.message||"Could not run endpoint check.");}finally{if(button)button.disabled=false;}}
document.addEventListener("click",event=>{const button=event.target.closest(".nx-check-integration");if(button)nxRunCheck(button.dataset.checkId,button);});

document.addEventListener("click",async event=>{
 const button=event.target.closest(".nx-edit-integration");
 if(!button||!nxSession)return;
 button.disabled=true;
 try{
  await nxFresh();
  const r=await fetch(NX_URL+"/rest/v1/integrations?id=eq."+encodeURIComponent(button.dataset.editId)+"&select=id,name,provider,base_url",{headers:nxHeaders(nxSession.access_token)});
  const data=await r.json().catch(()=>[]);
  const item=Array.isArray(data)?data[0]:null;
  if(!r.ok||!item)throw new Error("Could not load this integration.");
  document.getElementById("integrationId").value=item.id;
  document.getElementById("integrationName").value=item.name||"";
  document.getElementById("integrationType").value=item.provider||"Custom API";
  document.getElementById("integrationEndpoint").value=item.base_url||"";
  document.getElementById("modalTitle").textContent="Edit integration";
  document.querySelector("#integrationForm button[type=submit]").textContent="Save changes";
  document.getElementById("modalBackdrop").classList.remove("hidden");
 }catch(error){nxShow(error.message||"Could not edit integration.");}
 finally{button.disabled=false;}
});
