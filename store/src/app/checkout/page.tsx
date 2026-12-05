"use client";

import { useState } from "react";
import { Account } from "../account/Account";
import { authClient } from "@/lib/account-client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ProductVisual } from "@/components/ProductVisual";
import { useCatalog } from "@/context/CatalogContext";
import { useCart } from "@/context/CartContext";
import { CURRENCIES, formatCurrencyPrice } from "@/data/currencies";

const usd = CURRENCIES.find(currency => currency.id === "US-USD")!;
const price = (amount: number) => formatCurrencyPrice(amount, usd);

export default function Checkout() {
  const catalog = useCatalog();
  const { items, removeFromCart, isHydrated } = useCart();
  const params = useSearchParams();
  const buy = params.get("buy");
  const savedPacks = params.getAll("pack");
  const products = buy !== null ? catalog.filter(p => p.slug === buy) : savedPacks.length ? catalog.filter(p => savedPacks.includes(p.slug)) : items.map(i => i.product);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = price(products.reduce((sum, p) => sum + p.price, 0));

  async function simulate() {
    if (busy || !products.length) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await authClient().auth.getSession();
      if (!data.session) throw new Error("Sign in with your email above to save this demo purchase.");
      const slugs = products.map(p => p.slug).sort();
      const key = "pending-demo:" + data.session.user.id + ":" + slugs.join(",");
      const id = sessionStorage.getItem(key) || crypto.randomUUID();
      sessionStorage.setItem(key, id);
      const response = await fetch("/api/demo-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token },
        body: JSON.stringify({ id, slugs })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the order.");
      const query = new URLSearchParams({ view: "orders", order: id });
      for (const p of products) {
        if (buy === null) removeFromCart(p.id);
      }
      sessionStorage.removeItem(key);
      router.replace("/account?" + query.toString());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
      setBusy(false);
    }
  }

  if (!buy && !isHydrated) return <p className="mx-auto max-w-xl px-6 py-24" role="status">Loading your bag…</p>;
  if (!products.length && !busy) return <section className="mx-auto max-w-xl px-6 py-24"><h1 className="text-3xl font-semibold">Choose a pack to preview checkout</h1><Link className="mt-6 inline-block underline" href="/collections/wallpapers">Browse wallpapers</Link></section>;

  const summary = products.map(p => <div key={p.id} className="flex items-center gap-4 border-b border-black/10 py-4">
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-white"><ProductVisual product={p} sizes="64px" /></div>
    <div className="flex-1"><p className="text-sm font-semibold">{p.title}</p><p className="mt-1 text-xs text-neutral-600">Digital download</p></div>
    <p className="text-sm">{price(p.price)}</p>
  </div>);

  return <section className="checkout-shell mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-16">
    <Link className="mb-6 inline-flex items-center gap-2 text-sm text-neutral-600" href={buy ? "/products/" + buy : "/cart"}><ArrowLeft size={16}/> Back to {buy ? "pack" : "bag"}</Link>
    <div className="grid overflow-hidden rounded-2xl border border-neutral-200 lg:grid-cols-[1.05fr_1fr]">
      <details className="bg-stone-100 px-5 py-4 lg:hidden"><summary className="cursor-pointer text-sm font-semibold">Order summary <span className="float-right">USD {total}</span></summary>{summary}</details>
      <div className="flex flex-col items-start px-6 py-9 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Checkout preview</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Review your order</h1>
        <p className="my-4 text-sm text-neutral-600">Private test for iPhone Duo wallpaper packs. No payment will be taken.</p>
        <Account checkout orders={false} packs={products.map(p => p.slug)}>
          <button onClick={simulate} disabled={busy} className="flex w-full items-center justify-between rounded-lg bg-neutral-950 px-5 py-4 font-semibold text-white disabled:opacity-60">
            {busy ? "Placing order…" : "Place demo order"}<ArrowRight size={19}/>
          </button>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        </Account>
      </div>
      <aside className="hidden bg-stone-100 p-9 lg:block"><h2 className="text-lg font-semibold">Order summary</h2>{summary}<div className="mt-6 flex items-baseline justify-between font-semibold"><span>Total</span><span className="text-xl"><small className="mr-2 text-xs text-neutral-500">USD</small>{total}</span></div></aside>
    </div>
  </section>;
}
