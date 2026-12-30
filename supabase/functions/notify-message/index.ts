// Supabase Edge Function: push alert for a message.
//  - Admin writes to a member  -> the member's devices get the alert.
//  - Member sends feedback     -> every admin device gets the alert.
// The caller's login is checked here. Same secrets as notify-new-video:
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, SITE_URL
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!, service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const pub = Deno.env.get("VAPID_PUBLIC_KEY"), priv = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com";
  const site = (Deno.env.get("SITE_URL") || "https://ahmed-istiaq.github.io/Anatomy-album/").replace(/\/?$/, "/");
  if (!pub || !priv) return json({ error: "VAPID keys are not set in Supabase secrets." }, 500);

  const asUser = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
  const { data: u } = await asUser.auth.getUser();
  const me = u?.user?.id;
  if (!me) return json({ error: "Sign in first." }, 401);

  let body: { message_id?: string } = {};
  try { body = await req.json(); } catch (_) { /* empty */ }
  const id = String(body.message_id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "message_id is missing." }, 400);

  const db = createClient(url, service, { auth: { persistSession: false } });
  const { data: m } = await db.from("av_messages").select("id,user_id,from_admin,kind,body,created_at").eq("id", id).maybeSingle();
  if (!m) return json({ error: "Message not found." }, 404);
  if (Date.now() - Date.parse(m.created_at) > 10 * 60 * 1000) return json({ error: "Too old to notify." }, 400);

  // Only the author may trigger the alert: an admin for admin messages, the member for their own feedback.
  const { data: isAdmin } = await asUser.rpc("is_admin");
  if (m.from_admin ? isAdmin !== true : m.user_id !== me) return json({ error: "Not allowed." }, 403);

  let userIds: string[] = [];
  let title = "", link = "";
  const text = String(m.body).replace(/\s+/g, " ").slice(0, 140);
  if (m.from_admin) {
    userIds = [m.user_id];
    title = "New message from Anatomy Album";
    link = `${site}#/inbox`;
  } else {
    const { data: a } = await db.from("admins").select("user_id");
    userIds = (a || []).map((x: { user_id: string }) => x.user_id);
    const { data: p } = await db.from("profiles").select("full_name").eq("id", m.user_id).maybeSingle();
    title = `${m.kind === "feedback" ? "Feedback" : "Message"} from ${p?.full_name || "a member"}`;
    link = `${site}#/admin/messages/${m.user_id}`;
  }
  if (!userIds.length) return json({ sent: 0, devices: 0 });

  webpush.setVapidDetails(subject, pub, priv);
  const { data: subs } = await db.from("push_subscriptions").select("endpoint,p256dh,auth").in("user_id", userIds);
  const payload = JSON.stringify({ title, body: text, url: link, tag: `msg-${m.user_id}` });
  let sent = 0, failed = 0; const dead: string[] = [];
  await Promise.all((subs || []).map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 * 3 }); sent++; }
    catch (e) { failed++; const c = (e as { statusCode?: number }).statusCode; if (c === 404 || c === 410) dead.push(s.endpoint); }
  }));
  if (dead.length) await db.from("push_subscriptions").delete().in("endpoint", dead);
  return json({ sent, failed, devices: (subs || []).length });
});
