const BASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://rhvx13.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function fromBase64(value: string) { return Uint8Array.from(atob(value), c => c.charCodeAt(0)); }
async function decryptSecret(ciphertext: string, iv: string) {
  const raw = Deno.env.get("NEXORA_OAUTH_ENCRYPTION_KEY") ?? "";
  if (!raw) throw new Error("OAuth encryption is not configured.");
  const bytes = fromBase64(raw);
  if (bytes.length !== 32) throw new Error("OAuth encryption key is invalid.");
  const key = await crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["decrypt"]);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, key, fromBase64(ciphertext));
  return new TextDecoder().decode(clear);
}
async function rest(path: string, init: RequestInit = {}) {
  if (!BASE_URL || !SERVICE_KEY) throw new Error("Server configuration is unavailable.");
  const response = await fetch(BASE_URL + "/rest/v1/" + path, {
    ...init,
    headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error("Database request failed (" + response.status + ").");
  return data;
}
async function userFromRequest(req: Request) {
  const authorization = req.headers.get("Authorization") ?? "";
  const apiKey = req.headers.get("apikey") ?? "";
  if (!authorization.startsWith("Bearer ") || !apiKey) throw new Error("Sign in is required.");
  const response = await fetch(BASE_URL + "/auth/v1/user", { headers: { Authorization: authorization, apikey: apiKey } });
  if (!response.ok) throw new Error("Your session is invalid or expired. Sign in again.");
  const user = await response.json();
  if (!user?.id) throw new Error("Could not verify your account.");
  return user;
}
function escapeText(value: string) { return value.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!)); }
async function attemptSend(send: () => Promise<void>) {
  // A provider timeout can mean the remote service accepted the message but
  // its response was lost. Do not retry an ambiguous send automatically:
  // that can create duplicate emails or Slack messages.
  try {
    await send();
    return { status: "sent", attempts: 1, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delivery failed.";
    return { status: "failed", attempts: 1, error: message.slice(0, 500) };
  }
}
async function verifiedAccountEmail(ownerId: string) {
  if (!BASE_URL || !SERVICE_KEY) throw new Error("Server configuration is unavailable.");
  const response = await fetch(BASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(ownerId), {
    headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY },
  });
  const data = await response.json().catch(() => ({}));
  const user = data?.user ?? data;
  if (!response.ok || user?.id !== ownerId) throw new Error("Could not verify the workspace account email.");
  if (typeof user.email !== "string" || !user.email_confirmed_at) throw new Error("Confirm your workspace account email before enabling email notifications.");
  return user.email;
}
async function sendEmail(ownerId: string, preferences: any, subject: string, message: string) {
  const key = Deno.env.get("RESEND_API_KEY") ?? "";
  const from = Deno.env.get("NEXORA_FROM_EMAIL") ?? "";
  if (!key || !from) throw new Error("Email delivery is not configured by the project owner.");
  if (typeof preferences.email_address !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(preferences.email_address)) throw new Error("Add a valid notification email address.");
  const verifiedEmail = await verifiedAccountEmail(ownerId);
  if (preferences.email_address.trim().toLowerCase() !== verifiedEmail.trim().toLowerCase()) {
    throw new Error("Email notifications can only be sent to the verified email on this workspace account.");
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [verifiedEmail], subject, text: message }),
  });
  if (!response.ok) throw new Error("Email provider rejected the delivery (HTTP " + response.status + ").");
}
async function sendSlack(ownerId: string, preferences: any, message: string) {
  if (!preferences.slack_channel_id) throw new Error("Choose a Slack channel for notifications.");
  const connections = await rest("provider_connections?select=id,owner_id,provider,status&owner_id=eq." + encodeURIComponent(ownerId) + "&provider=eq.slack&status=eq.connected&limit=1");
  const connection = Array.isArray(connections) ? connections[0] : null;
  if (!connection) throw new Error("Connect a Slack workspace before enabling Slack notifications.");
  const credentials = await rest("provider_credentials?select=access_token_ciphertext,access_token_iv,refresh_token_ciphertext,refresh_token_iv,token_expires_at&connection_id=eq." + encodeURIComponent(connection.id) + "&limit=1");
  const credential = Array.isArray(credentials) ? credentials[0] : null;
  if (!credential) throw new Error("Slack authorization data is unavailable. Reconnect Slack.");
  let token = await decryptSecret(credential.access_token_ciphertext, credential.access_token_iv);
  const expiry = credential.token_expires_at ? new Date(credential.token_expires_at).getTime() : 0;
  if (expiry && expiry <= Date.now() + 5 * 60_000 && credential.refresh_token_ciphertext) {
    const refresh = await decryptSecret(credential.refresh_token_ciphertext, credential.refresh_token_iv);
    const clientId = Deno.env.get("SLACK_CLIENT_ID") ?? "";
    const clientSecret = Deno.env.get("SLACK_CLIENT_SECRET") ?? "";
    const form = new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh, client_id: clientId, client_secret: clientSecret });
    const refreshed = await fetch("https://slack.com/api/oauth.v2.access", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form });
    const data = await refreshed.json().catch(() => ({}));
    if (!refreshed.ok || data.ok !== true || !data.access_token) throw new Error("Slack token refresh failed. Reconnect Slack.");
    token = data.access_token;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const rawKey = fromBase64(Deno.env.get("NEXORA_OAUTH_ENCRYPTION_KEY") ?? "");
    const cryptoKey = await crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["encrypt"]);
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cryptoKey, new TextEncoder().encode(token));
    const encoded = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
    const rotatedRefresh = data.refresh_token ? data.refresh_token : await decryptSecret(credential.refresh_token_ciphertext, credential.refresh_token_iv);
    const refreshIv = crypto.getRandomValues(new Uint8Array(12));
    const encryptedRefresh = await crypto.subtle.encrypt({ name: "AES-GCM", iv: refreshIv }, cryptoKey, new TextEncoder().encode(rotatedRefresh));
    await rest("provider_credentials?on_conflict=connection_id", {
      method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        connection_id: connection.id, owner_id: ownerId,
        access_token_ciphertext: encoded(new Uint8Array(encrypted)), access_token_iv: encoded(iv),
        refresh_token_ciphertext: encoded(new Uint8Array(encryptedRefresh)), refresh_token_iv: encoded(refreshIv),
        token_expires_at: data.expires_in ? new Date(Date.now() + Number(data.expires_in) * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      }),
    });
  }
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ channel: preferences.slack_channel_id, text: message, unfurl_links: false, unfurl_media: false }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok !== true) throw new Error("Slack rejected the notification. Check the selected channel and bot membership.");
}
async function logicalDeliveryId(ownerId: string, alertId: string | null, channel: string, eventType: string) {
  // Alert notifications use a stable key so concurrent/repeated dispatches collide on the table's UUID primary key.
  // User-requested test sends are intentionally unique per click.
  if (eventType === "test") return crypto.randomUUID();
  if (!alertId) throw new Error("Alert ID is required for an alert notification.");
  const material = new TextEncoder().encode("nexora-notification-v1:" + ownerId + ":" + alertId + ":" + channel + ":" + eventType);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", material));
  digest[6] = (digest[6] & 0x0f) | 0x80; // RFC 9562 UUIDv8: application-defined SHA-256 key
  digest[8] = (digest[8] & 0x3f) | 0x80;
  const hex = Array.from(digest.slice(0, 16), byte => byte.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
}
async function reserveDelivery(ownerId: string, alertId: string | null, channel: string, eventType: string) {
  const id = await logicalDeliveryId(ownerId, alertId, channel, eventType);
  const inserted = await rest("notification_deliveries?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({
      id, owner_id: ownerId, alert_id: alertId, channel, event_type: eventType,
      status: "failed", attempts: 0,
      last_error: "Dispatch reservation created; final delivery outcome is pending.",
    }),
  });
  return { id, claimed: Array.isArray(inserted) && inserted.some((row: any) => row.id === id) };
}
async function finalizeDelivery(ownerId: string, id: string, result: any) {
  await rest("notification_deliveries?id=eq." + encodeURIComponent(id) + "&owner_id=eq." + encodeURIComponent(ownerId), {
    method: "PATCH", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      status: result.status, attempts: result.attempts, last_error: result.error,
      sent_at: result.status === "sent" ? new Date().toISOString() : null,
    }),
  });
}
async function deliver(ownerId: string, preferences: any, alertId: string | null, eventType: string, severity: string, title: string, message: string) {
  const channels: string[] = [];
  if (preferences.email_enabled) channels.push("email");
  if (preferences.slack_enabled) channels.push("slack");
  const results: Array<{ channel: string; status: string; attempts: number; error: string | null }> = [];
  for (const channel of channels) {
    // The unique primary-key insert is the atomic claim. Only its winner may contact the provider.
    const reservation = await reserveDelivery(ownerId, alertId, channel, eventType);
    if (!reservation.claimed) {
      results.push({ channel, status: "skipped", attempts: 0, error: "Duplicate dispatch suppressed; an earlier worker already claimed this event." });
      continue;
    }
    if (preferences.critical_only && severity !== "critical" && eventType !== "test") {
      const skipped = { status: "skipped", attempts: 0, error: "Critical-only preference." };
      await finalizeDelivery(ownerId, reservation.id, skipped);
      results.push({ channel, ...skipped });
      continue;
    }
    const result = await attemptSend(async () => {
      if (channel === "email") await sendEmail(ownerId, preferences, title, message);
      else await sendSlack(ownerId, preferences, message);
    });
    await finalizeDelivery(ownerId, reservation.id, result);
    results.push({ channel, status: result.status, attempts: result.attempts, error: result.error });
  }
  return { skipped: results.filter(result => result.status === "skipped").length, results };
}
async function reconcileStaleNotifications() {
  const pending = "Dispatch reservation created; final delivery outcome is pending.";
  const cutoff = new Date(Date.now() - 10 * 60_000).toISOString();
  const rows = await rest(
    "notification_deliveries?select=id,owner_id&status=eq.failed&attempts=eq.0&last_error=eq." +
      encodeURIComponent(pending) + "&created_at=lt." + encodeURIComponent(cutoff) + "&limit=100",
  );
  const stale = Array.isArray(rows) ? rows : [];
  const review = "Manual review required: the dispatcher reserved this notification but did not record a final provider result. Check provider activity before any manual resend; automatic retry is disabled to avoid duplicates.";
  let flagged = 0;
  for (const row of stale) {
    await rest(
      "notification_deliveries?id=eq." + encodeURIComponent(row.id) +
        "&owner_id=eq." + encodeURIComponent(row.owner_id) +
        "&status=eq.failed&attempts=eq.0&last_error=eq." + encodeURIComponent(pending),
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ last_error: review }),
      },
    );
    flagged++;
  }
  return { ok: true, flagged_for_manual_review: flagged };
}
async function dispatchAlert(body: any) {
  const alertId = String(body.alert_id ?? "");
  const eventType = body.event_type === "resolved" ? "resolved" : "opened";
  if (!/^[0-9a-f-]{36}$/i.test(alertId)) throw new Error("A valid alert ID is required.");
  const alerts = await rest("integration_alerts?select=id,owner_id,integration_id,severity,message,status&id=eq." + encodeURIComponent(alertId) + "&limit=1");
  const alert = Array.isArray(alerts) ? alerts[0] : null;
  if (!alert) return { ok: true, skipped: "alert_not_found" };
  const prefsRows = await rest("notification_preferences?select=*&owner_id=eq." + encodeURIComponent(alert.owner_id) + "&limit=1");
  const preferences = Array.isArray(prefsRows) ? prefsRows[0] : null;
  if (!preferences || (!preferences.email_enabled && !preferences.slack_enabled)) return { ok: true, skipped: "no_channels_enabled" };
  const integrations = await rest("integrations?select=name&id=eq." + encodeURIComponent(alert.integration_id) + "&limit=1");
  const name = Array.isArray(integrations) && integrations[0]?.name ? String(integrations[0].name) : "Integration";
  const title = eventType === "resolved" ? "NEXORA CONNECT: alert resolved" : "NEXORA CONNECT: " + alert.severity + " alert";
  const message = eventType === "resolved"
    ? name + " recovered. " + String(alert.message ?? "The alert has been resolved.")
    : name + " — " + String(alert.message ?? "A monitoring alert was opened.");
  return { ok: true, ...(await deliver(alert.owner_id, preferences, alert.id, eventType, alert.severity, title, message)) };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "dispatch");
    if (action === "dispatch") {
      if (!SERVICE_KEY || req.headers.get("Authorization") !== "Bearer " + SERVICE_KEY) return json({ error: "Unauthorized." }, 401);
      return json(await dispatchAlert(body));
    }
    if (action === "reconcile") {
      if (!SERVICE_KEY || req.headers.get("Authorization") !== "Bearer " + SERVICE_KEY) return json({ error: "Unauthorized." }, 401);
      return json(await reconcileStaleNotifications());
    }
    if (action === "test") {
      const user = await userFromRequest(req);
      const rows = await rest("notification_preferences?select=*&owner_id=eq." + encodeURIComponent(user.id) + "&limit=1");
      const preferences = Array.isArray(rows) ? rows[0] : null;
      if (!preferences || (!preferences.email_enabled && !preferences.slack_enabled)) return json({ error: "Enable and save at least one notification channel first." }, 409);
      const result = await deliver(user.id, preferences, null, "test", "critical", "NEXORA CONNECT test notification", "This is a test notification from your NEXORA CONNECT workspace.");
      return json({ ok: true, ...result });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Notification request failed.";
    return json({ error: message }, message.includes("Sign in") || message.includes("session") ? 401 : 400);
  }
});
