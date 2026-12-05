"use client";

import { authClient } from "@/lib/account-client";
import { Orders } from "./Orders";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

export function Account({ orders, orderId, checkout = false, children }: { orders: boolean; orderId?: string; checkout?: boolean; children?: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let version = 0;
    let unsubscribe: (() => void) | undefined;
    try {
      const auth = authClient().auth;
      const { data } = auth.onAuthStateChange((_event, session) => {
        const current = ++version;
        if (!session) {
          setUser(null);
          setLoading(false);
          return;
        }
        // Resolve the profile against Auth after the session callback releases its lock.
        setTimeout(async () => {
          if (!active || current !== version) return;
          try {
            const result = await auth.getUser();
            if (!active || current !== version) return;
            setUser(result.data.user);
            setError(result.error ? "Could not load your profile. Please sign in again." : "");
          } catch {
            if (active && current === version) setError("Could not reach your profile. Please try again.");
          } finally {
            if (active && current === version) setLoading(false);
          }
        }, 0);
      });
      unsubscribe = () => data.subscription.unsubscribe();
      if (new URLSearchParams(location.hash.slice(1)).has("error")) {
        setError("This sign-in link could not be used. Request a fresh link below.");
      }
    } catch {
      setError("Email sign-in is unavailable. Please try again later.");
      setLoading(false);
    }
    return () => { active = false; unsubscribe?.(); };
  }, []);

  async function sendLink(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { error } = await authClient().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.href.split("#")[0] },
      });
      if (error) setError(error.status === 429 ? "Please wait before requesting another link." : "Could not send the sign-in link. Please try again.");
      else setSent(true);
    } catch {
      setError("Email sign-in is unavailable. Please try again later.");
    } finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true);
    try {
      const { error } = await authClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      setEmail(""); setSent(false); setError("");
    } catch {
      setError("Could not sign out. Please try again.");
    } finally { setBusy(false); }
  }

  const button = "w-full rounded-md bg-neutral-950 px-4 py-3 text-sm font-medium text-white disabled:opacity-50";
  return <section className={checkout ? "my-4 w-full" : "mx-auto max-w-md px-6 py-16"}>
    {!checkout && <h1 className="mb-6 text-3xl font-semibold">{orders ? "Orders" : "Profile"}</h1>}
    {loading ? <p role="status">Loading account…</p> : user ? <div className="space-y-5">
      {orders ? <Orders key={user.id} userId={user.id} orderId={orderId}/> : <div><p className="text-sm text-neutral-500">{checkout ? "Ordering as" : "Email address"}</p><p className="break-all">{user.email}</p></div>}
      {!checkout && <Link className="block text-sm underline" href={orders ? "/account" : "/account?view=orders"}>{orders ? "View profile" : "View orders"}</Link>}
      <button className={checkout ? "text-sm text-neutral-600 underline" : button} disabled={busy} onClick={signOut}>{checkout ? "Use a different email" : "Sign out"}</button>
      {children}
    </div> : sent ? <div className="space-y-4">
      <p role="status">Check <strong>{email.trim()}</strong> for your sign-in link.{checkout && " Open it to return to checkout."}</p>
      <button className="text-sm underline" onClick={() => { setSent(false); setError(""); }}>Use another email or request a new link</button>
    </div> : <form onSubmit={sendLink} className="space-y-4">
      <p className="text-sm text-neutral-600">{checkout ? "Enter your email to save this order and access your wallpapers later." : "We’ll email you a link to sign in."}</p>
      <label className="block text-sm" htmlFor="account-email">Email address</label>
      <input id="account-email" required type="email" autoComplete="email" value={email} disabled={busy}
        onChange={event => setEmail(event.target.value)} className="w-full rounded-md border px-3 py-3"/>
      <button className={button} disabled={busy}>{busy ? "Sending…" : "Email me a sign-in link"}</button>
    </form>}
    {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
  </section>;
}
