function json(body: unknown, status=200) { return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}}); }
function publicV4(ip:string) {
  const p=ip.split(".").map(Number);
  if(p.length!==4||p.some(n=>!Number.isInteger(n)||n<0||n>255))return false;
  const [a,b,c]=p;
  // Deny private, loopback, link-local, shared, documentation,
  // benchmarking, protocol-assignment, multicast and reserved ranges.
  if(a===0||a===10||a===127||a>=224)return false;
  if(a===100&&b>=64&&b<=127)return false;
  if(a===169&&b===254)return false;
  if(a===172&&b>=16&&b<=31)return false;
  if(a===192&&b===168)return false;
  if(a===192&&b===0&&c===0)return false;
  if(a===192&&b===0&&c===2)return false;
  if(a===192&&b===88&&c===99)return false;
  if(a===198&&(b===18||b===19))return false;
  if(a===198&&b===51&&c===100)return false;
  if(a===203&&b===0&&c===113)return false;
  return true;
}
function parseIPv6Words(ip:string):number[] {
  const value=ip.toLowerCase();
  if(value.includes("%")||value.includes("."))return [];
  const halves=value.split("::");
  if(halves.length>2)return [];
  const left=halves[0]?halves[0].split(":"):[];
  const right=halves.length===2&&halves[1]?halves[1].split(":"):[];
  const valid=(part:string)=>/^[0-9a-f]{1,4}$/.test(part);
  if([...left,...right].some(part=>!valid(part)))return [];
  if(halves.length===1&&left.length!==8)return [];
  if(halves.length===2&&left.length+right.length>=8)return [];
  const words=halves.length===1?left:[...left,...Array(8-left.length-right.length).fill("0"),...right];
  return words.length===8?words.map(part=>parseInt(part,16)):[];
}
function publicV6(ip:string) {
  const words=parseIPv6Words(ip);
  if(words.length!==8)return false;
  const [first,second]=words;
  // Permit only global-unicast 2000::/3; block special-use,
  // transition and documentation allocations.
  if(first<0x2000||first>0x3fff)return false;
  if(first===0x2001&&(second<=0x01ff||second===0x0db8))return false;
  if(first===0x2002||first===0x3fff)return false;
  return true;
}
async function validateHost(host:string) {
  const normalized=host.toLowerCase();
  if(!normalized||normalized==="localhost"||normalized.endsWith(".localhost")||normalized.endsWith(".local")||normalized.endsWith(".internal")||normalized.endsWith(".")||!normalized.includes(".")||/^[0-9.]+$/.test(normalized)||normalized.includes(":"))throw new Error("A fully qualified public DNS hostname is required.");
  const rs=await Promise.allSettled([Deno.resolveDns(normalized,"A"),Deno.resolveDns(normalized,"AAAA")]);
  const ips:string[]=[]; for(const r of rs)if(r.status==="fulfilled")ips.push(...r.value);
  if(!ips.length||ips.some(ip=>ip.includes(":")?!publicV6(ip):!publicV4(ip)))throw new Error("The hostname did not resolve exclusively to permitted public IP addresses.");
}
const baseUrl=Deno.env.get("SUPABASE_URL")!; const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers={apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"};
async function api(path:string,init:RequestInit={}) { const r=await fetch(baseUrl+"/rest/v1/"+path,{...init,headers:{...headers,...(init.headers||{})}}); const raw=await r.text(); let d:any=null; try{d=raw?JSON.parse(raw):null;}catch{d=raw;} if(!r.ok)throw new Error("Database request failed ("+r.status+"): "+(d?.message||d?.hint||"unknown error")); return d; }
async function addEvent(id:string,type:string,severity:string,message:string){await api("integration_events",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({integration_id:id,event_type:type,severity,message})});}
async function reconcileNotifications(){
  try{
    const response=await fetch(baseUrl+"/functions/v1/notification-dispatch",{method:"POST",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},body:JSON.stringify({action:"reconcile"})});
    if(!response.ok)console.error("NEXORA notification reconciliation returned HTTP "+response.status);
  }catch(error){console.error("NEXORA notification reconciliation failed.",error);}
}
async function dispatchAlert(alertId:string,eventType:"opened"|"resolved"){try{const response=await fetch(baseUrl+"/functions/v1/notification-dispatch",{method:"POST",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},body:JSON.stringify({action:"dispatch",alert_id:alertId,event_type:eventType})});if(!response.ok)console.error("NEXORA notification dispatch returned HTTP "+response.status);}catch(error){console.error("NEXORA notification dispatch failed.",error);}}
async function checkEndpoint(raw:string, expectedStatus:number|null, expectedContentType:string|null, maxLatency:number|null){
  if(typeof raw!=="string"||raw.length>2048)throw new Error("Endpoint URL must be a string no longer than 2048 characters.");
  const u=new URL(raw);
  if(u.protocol!=="https:"||u.username||u.password||(u.port&&u.port!=="443")||!u.hostname||u.hostname.endsWith("."))throw new Error("Only public HTTPS endpoints on the standard port are supported.");
  await validateHost(u.hostname);
  const start=performance.now();
  try{
    const r=await fetch(u,{method:"HEAD",redirect:"manual",signal:AbortSignal.timeout(7000),headers:{"User-Agent":"NEXORA-CONNECT-Monitor/1.0","Accept":"*/*"}});
    try{await r.body?.cancel();}catch{}
    const ms=Math.max(0,Math.round(performance.now()-start));
    let status:"healthy"|"degraded"|"down";
    let summary:string;
    if(r.status>=200&&r.status<300){
      if(expectedStatus!==null&&r.status!==expectedStatus){status="degraded";summary="Expected HTTP "+expectedStatus+" but received HTTP "+r.status+".";}
      else if(expectedContentType!==null&&(r.headers.get("content-type")||"").split(";")[0].trim().toLowerCase()!==expectedContentType){const actual=(r.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();status="degraded";summary=actual?"Expected Content-Type "+expectedContentType+" but received "+actual+".":"Expected Content-Type "+expectedContentType+" but the HEAD response did not include that header.";}
      else{status="healthy";summary="Endpoint response metadata matched the configured contract (HTTP "+r.status+").";}
    }else if(r.status>=300&&r.status<500){status="degraded";summary="Endpoint is reachable but returned HTTP "+r.status+".";}
    else{status="down";summary="Endpoint returned HTTP "+r.status+".";}
    if(status==="healthy"&&maxLatency!==null&&ms>maxLatency){status="degraded";summary="Response time "+ms+" ms exceeded the configured limit of "+maxLatency+" ms.";}
    return{status,latency_ms:ms,http_status:r.status,summary};
  }catch(e){
    return{status:"down",latency_ms:Math.max(0,Math.round(performance.now()-start)),http_status:null,summary:e instanceof Error&&e.name==="TimeoutError"?"Endpoint timed out after 7 seconds.":"Endpoint could not be reached over HTTPS."};
  }
}
Deno.serve(async(req:Request)=>{if(req.method!=="POST")return json({error:"Method not allowed."},405);if(!baseUrl||!serviceKey)return json({error:"Server configuration unavailable."},500);const supplied=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");let authorized=false;try{const authResponse=await fetch(baseUrl+"/rest/v1/rpc/verify_nexora_monitor_token",{method:"POST",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},body:JSON.stringify({p_token:supplied})});authorized=authResponse.ok&&(await authResponse.json())===true;}catch{}if(!authorized)return json({error:"Unauthorized."},401);await reconcileNotifications();const started=Date.now();let checked=0,skipped=0,failed=0,alertsOpened=0,alertsResolved=0;try{const items=await api("integrations?select=id,owner_id,name,base_url,expected_status_code,expected_content_type,max_latency_ms,monitor_interval_minutes,alert_after_failures&monitor_enabled=eq.true&base_url=not.is.null&order=monitor_last_run_at.asc.nullsfirst&limit=5");for(const item of(Array.isArray(items)?items:[])){try{const now=new Date();const last=await api("integration_checks?select=checked_at&integration_id=eq."+encodeURIComponent(item.id)+"&order=checked_at.desc&limit=1");const lastAt=last?.[0]?.checked_at?new Date(last[0].checked_at).getTime():0;const interval=Math.max(5,Math.min(60,Number(item.monitor_interval_minutes)||15));if(lastAt&&now.getTime()-lastAt<interval*60000){await api("integrations?id=eq."+encodeURIComponent(item.id),{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({monitor_last_run_at:now.toISOString()})});skipped++;continue;}let result:any;try{result=await checkEndpoint(item.base_url,item.expected_status_code==null?null:Number(item.expected_status_code),item.expected_content_type||null,item.max_latency_ms==null?null:Number(item.max_latency_ms));}catch(e){result={status:"down",latency_ms:null,summary:e instanceof Error?e.message:"Endpoint validation failed."};}const at=new Date().toISOString();await api("integration_checks",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({integration_id:item.id,checked_at:at,status:result.status,http_status:result.http_status,latency_ms:result.latency_ms,summary:result.summary})});await api("integrations?id=eq."+encodeURIComponent(item.id),{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:result.status,monitor_last_run_at:at})});checked++;const threshold=Math.max(1,Math.min(5,Number(item.alert_after_failures)||2));const recent=await api("integration_checks?select=status&integration_id=eq."+encodeURIComponent(item.id)+"&order=checked_at.desc&limit="+threshold);let consecutive=0;for(const row of(Array.isArray(recent)?recent:[])){if(row.status==="healthy")break;consecutive++;}const opened=await api("integration_alerts?select=id&integration_id=eq."+encodeURIComponent(item.id)+"&status=eq.open&limit=1");const alert=opened?.[0];if(result.status==="healthy"){if(alert){await api("integration_alerts?id=eq."+encodeURIComponent(alert.id),{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status:"resolved",resolved_at:at,last_status:"healthy",message:"Recovered: "+item.name+" is responding successfully."})});await addEvent(item.id,"alert.resolved","info",item.name+" recovered after scheduled monitoring.");await dispatchAlert(alert.id,"resolved");alertsResolved++;}}else if(consecutive>=threshold){const severity=result.status==="down"?"critical":"warning";const message=item.name+": "+result.summary+" Consecutive failed checks: "+consecutive+".";if(alert){await api("integration_alerts?id=eq."+encodeURIComponent(alert.id),{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({last_triggered_at:at,last_status:result.status,consecutive_failures:consecutive,severity,message})});}else{const createdAlerts=await api("integration_alerts",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({owner_id:item.owner_id,integration_id:item.id,status:"open",severity,message,last_status:result.status,consecutive_failures:consecutive,first_triggered_at:at,last_triggered_at:at})});await addEvent(item.id,"alert.opened",severity,message);if(Array.isArray(createdAlerts)&&createdAlerts[0]?.id)await dispatchAlert(createdAlerts[0].id,"opened");alertsOpened++;}}}catch(e){failed++;}}return json({ok:true,checked,skipped,failed,alerts_opened:alertsOpened,alerts_resolved:alertsResolved,duration_ms:Date.now()-started});}catch(e){return json({error:e instanceof Error?e.message:"Monitoring run failed."},500);}});
