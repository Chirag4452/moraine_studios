"use client";

import { authClient } from "@/lib/account-client";
import Link from "next/link";
import { Package, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function AccountMenu() {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (new URLSearchParams(location.hash.slice(1)).has("access_token") &&
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      authClient();
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const subscription = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ? authClient().auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session))).data.subscription
      : undefined;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      subscription?.unsubscribe();
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <div className="relative" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label="Account" aria-expanded={open}
      onClick={() => setOpen(!open)} className="flex p-1.5 text-neutral-700">
      <User size={18} strokeWidth={1.5}/>
    </button>
    {open && <nav aria-label="Account" className="absolute right-0 top-full mt-3 w-64 rounded-xl border bg-white p-5 shadow-lg">
      <p className="mb-4 font-semibold">Account</p>
      {!signedIn && <Link href="/account" onClick={() => setOpen(false)} className="mb-3 block rounded-md bg-neutral-950 px-4 py-3 text-center text-sm text-white">Sign in with email</Link>}
      <div className="flex gap-2">
        <Link href="/account" onClick={() => setOpen(false)} className="flex flex-1 items-center justify-center gap-2 rounded-md border py-3 text-sm"><User size={16}/>Profile</Link>
        <Link href="/account?view=orders" onClick={() => setOpen(false)} className="flex flex-1 items-center justify-center gap-2 rounded-md border py-3 text-sm"><Package size={16}/>Orders</Link>
      </div>
    </nav>}
  </div>;
}
