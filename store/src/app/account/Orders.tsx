"use client";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/account-client";

type Order = { id: string; created_at: string; receipt_sent_at: string | null; items: {slug: string; title: string}[] };

export function Orders({ userId, orderId, receipts }: { receipts?: boolean; userId: string; orderId?: string }) {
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
      {order.items.map(item => <div key={item.slug} className="my-4">
        <p className="mb-2 text-sm font-medium">{item.title}</p>
        <button disabled={busy} className="w-full rounded-lg bg-neutral-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
          aria-label={"Download " + item.title} onClick={() => request(order.id, item.slug)}>Download wallpapers</button>
      </div>)}
      {order.receipt_sent_at && <p className="text-sm">Confirmation email sent.</p>}
      {receipts && !order.receipt_sent_at && <button disabled={busy} onClick={() => request(order.id)} className="mt-2 text-sm underline">Email me a receipt</button>}
    </article>)}
  </div>;
}
