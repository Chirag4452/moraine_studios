import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCatalog } from "@/lib/catalog";
import { PRODUCTS } from "@/data/products";

type Item = { slug: string; title: string };
const packSlugs = new Set(PRODUCTS.filter(p => p.designs?.length).map(p => p.slug));
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function handle(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return fail("Sign in to save your order.", 401);
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user }, error: authError } = await db.auth.getUser(token);
  if (authError || !user?.email || !user.email_confirmed_at) return fail("Sign in with your verified email.", 401);
  if (user.email.toLowerCase() !== process.env.WALLPAPER_TEST_EMAIL?.toLowerCase() ||
      !(Date.now() < Date.parse(process.env.WALLPAPER_TEST_UNTIL ?? ""))) {
    return fail("This private checkout test is unavailable for this account.", 403);
  }
  const body = await request.json().catch(() => null);
  const id = body?.id;
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))
    return fail("Invalid order reference.", 400);

  if (body.download !== undefined && body.slugs !== undefined) return fail("Invalid download request.", 400);
  if (body.slugs !== undefined) {
    const slugs = body.slugs;
    if (!Array.isArray(slugs) || !slugs.length || slugs.length > packSlugs.size || !slugs.every(s => packSlugs.has(s)))
      return fail("Only iPhone Duo packs are available for this test.", 400);
    const items = (await getCatalog()).filter(p => slugs.includes(p.slug)).map(({ slug, title }) => ({ slug, title }));
    if (items.length !== new Set(slugs).size) return fail("One of these packs is unavailable.", 400);
    const { error } = await db.from("demo_orders").upsert({ id, user_id: user.id, items }, { onConflict: "id", ignoreDuplicates: true });
    if (error) return fail("Your order could not be saved. Please try again.", 503);
  }
  const { data: order, error } = await db.from("demo_orders").select("items,receipt_sent_at")
    .eq("user_id", user.id).eq("id", id).maybeSingle();
  if (error) return fail("Could not load this order.", 503);
  if (!order) return fail("Order not found.", 404);
  const items: Item[] = order.items;
  if (body.slugs && (new Set(body.slugs).size !== items.length || !items.every(i => body.slugs.includes(i.slug))))
    return fail("These packs differ from the saved order.", 409);
  if (body.download !== undefined) {
    const slug = body.download;
    if (!packSlugs.has(slug) || !items.some(item => item.slug === slug))
      return fail("This wallpaper pack is unavailable for this order.", 404);
    const { data, error } = await db.storage.from("wallpaper-packs")
      .createSignedUrl(slug + ".zip", 120, { download: true });
    if (error) return fail("Could not prepare your download. Please try again.", 503);
    return NextResponse.json({ url: data.signedUrl }, { headers: { "Cache-Control": "private, no-store" } });
  }
  let sent = Boolean(order.receipt_sent_at);
  if (!sent && process.env.RESEND_API_KEY) {
    const base = process.env.STORE_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://morainestudio.com");
    const link = new URL("/account?view=orders&order=" + id, base).href;
    const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "demo-receipt-" + id },
      body: JSON.stringify({
        from: "Moraine Studio <orders@morainestudio.com>", to: [user.email],
        subject: "Demo order confirmed · Moraine Studio",
        text: ["Thank you! Your demo order is confirmed. No payment was taken.", "Order " + id, ...items.map(i => i.title), "View your order: " + link].join("\n"),
        html: '<h1>Demo order confirmed</h1><p>Thank you for choosing Moraine Studio. No payment was taken.</p><p>Order ' + id + '</p><ul>' + items.map(i => "<li>" + escape(i.title) + "</li>").join("") + '</ul><p><a href="' + escape(link) + '">View order and download wallpapers</a></p><p>Moraine Studio</p>'
      })
    }).catch(() => null);
    if (response?.ok) {
      sent = true;
      await db.from("demo_orders").update({receipt_sent_at: new Date().toISOString()}).eq("id", id);
    }
  }
  return NextResponse.json({id, sent});
}

export async function POST(request: Request) {
  try { return await handle(request); }
  catch { return fail("Could not complete your request. Please try again.", 503); }
}
