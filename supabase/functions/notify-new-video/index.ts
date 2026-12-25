// Supabase Edge Function: send a "new video" push notification to every subscribed device.
// Called from the Admin panel (the signed-in admin's login is checked here). Secrets (set in Supabase, never in GitHub):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (for example mailto:you@example.com), SITE_URL
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const pub = Deno.env.get("VAPID_PUBLIC_KEY");
  const priv = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com";
  const site = (Deno.env.get("SITE_URL") || "https://ahmed-istiaq.github.io/Anatomy-album/").replace(/\/?$/, "/");
  if (!pub || !priv) return json({ error: "VAPID keys are not set in Supabase secrets." }, 500);

  // 1) Only a signed-in admin may send.
  const authHeader = req.headers.get("Authorization") || "";
  const asUser = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: isAdmin, error: adminErr } = await asUser.rpc("is_admin");
  if (adminErr || isAdmin !== true) return json({ error: "Admins only." }, 403);

  let body: { video_id?: string; force?: boolean } = {};
  try { body = await req.json(); } catch (_) { /* empty */ }
  const id = String(body.video_id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "video_id is missing." }, 400);

  // 2) Load the video with the service role and check it is published.
  const db = createClient(url, service, { auth: { persistSession: false } });
  const { data: v, error: vErr } = await db.from("videos").select("id,title,youtube_id,region,description,thumbnail_url,is_published,notified_at,categories(name)").eq("id", id).maybeSingle();
  if (vErr || !v) return json({ error: "Video not found." }, 404);
  if (!v.is_published) return json({ error: "Publish the video first." }, 400);
  if (v.notified_at && !body.force) return json({ error: "Members were already notified about this video.", already: true }, 409);

  const image = v.thumbnail_url && /^https:\/\//.test(v.thumbnail_url)
    ? v.thumbnail_url
    : v.youtube_id ? `https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg` : undefined;
  const cat = (v as { categories?: { name?: string } }).categories?.name || "";
  const payload = JSON.stringify({
    title: `New video: ${v.title}`.slice(0, 120),
    body: [cat, v.region].filter(Boolean).join(" · ") + (v.description && !/^Sample entry/.test(v.description) ? `\n${String(v.description).slice(0, 110)}` : ""),
    image,
    url: `${site}#/video/${v.id}`,
    tag: `video-${v.id}`,
  });

  // 3) Send to every device. Dead subscriptions (404/410) are removed.
  webpush.setVapidDetails(subject, pub, priv);
  const { data: subs, error: sErr } = await db.from("push_subscriptions").select("endpoint,p256dh,auth");
  if (sErr) return json({ error: sErr.message }, 500);
  let sent = 0, failed = 0; const dead: string[] = [];
  const list = subs || [];
  for (let i = 0; i < list.length; i += 25) {
    await Promise.all(list.slice(i, i + 25).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 * 3 });
        sent++;
      } catch (e) {
        failed++;
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) dead.push(s.endpoint);
      }
    }));
  }
  if (dead.length) await db.from("push_subscriptions").delete().in("endpoint", dead);
  await db.from("videos").update({ notified_at: new Date().toISOString() }).eq("id", v.id);
  return json({ sent, failed, removed: dead.length, devices: list.length });
});
