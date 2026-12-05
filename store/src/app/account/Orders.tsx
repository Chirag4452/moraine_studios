"use client";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/account-client";

type Order = { id: string; created_at: string; receipt_sent_at: string | null; items: {slug: string; title: string}[] };

export function Orders({ userId, orderId }: { userId: string; orderId?: string }) {
  const [rows, setRows] = useState<Order[]>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setRows(undefined);
    setMessage("");
    let query = authClient().from("demo_orders").select("id,created_at,items,receipt_sent_at").eq("user_id", userId);
    if (orderId) query = query.eq("id", orderId);
    query.order("created_at", {ascending:false}).then(({data,error}) => {
      if (!active) return;
      if (error) setMessage("Could not load orders. Please refresh to try again.");
      else setRows(data as Order[]);
    });
    return () => { active = false; };
  }, [userId, orderId]);
  async function request(id: string, download?: string) {
    setBusy(true);
    setMessage(download ? "Preparing download…" : "Sending email…");
    try {
      const {data} = await authClient().auth.getSession();
      const response = await fetch("/api/demo-orders", {method:"POST", headers:{"Content-Type":"application/json", Authorization:"Bearer " + data.session?.access_token}, body:JSON.stringify({id, download})});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (download) {
        window.location.assign(result.url);
        setMessage("");
        return;
      }
      if (!result.sent) throw new Error("Email is unavailable. Your order is saved.");
      setRows(rows => rows?.map(o => o.id === id ? {...o, receipt_sent_at:new Date().toISOString()} : o));
      setMessage("Confirmation email sent.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5">
    {message && <p role="status">{message}</p>}
    {!message && !rows && <p>Loading orders…</p>}
    {rows?.length === 0 && <p>{orderId ? "This order could not be found in your account." : "You have no orders yet."}</p>}
    {rows?.map(order => <article key={order.id} className="rounded-lg border p-4">
      <h2 className="font-semibold">Demo order · {new Date(order.created_at).toLocaleDateString()}</h2>
      <p className="mb-3 text-sm">No payment taken.</p>
      {order.items.map(item => <button disabled={busy} className="mb-2 block text-left text-sm underline" key={item.slug}
        onClick={() => request(order.id, item.slug)}>{item.title} · Download wallpapers</button>)}
      {order.receipt_sent_at && <p className="text-sm">Confirmation email sent.</p>}
      {!order.receipt_sent_at && <button disabled={busy} onClick={() => request(order.id)} className="mt-2 text-sm underline">Send confirmation email</button>}
    </article>)}
  </div>;
}
