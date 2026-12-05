import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;
export function authClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase configuration");
  if (!client) {
    const returning = new URLSearchParams(location.hash.slice(1)).has("access_token");
    client = createClient(url, key);
    if (returning) void resumeCheckout(client);
  }
  return client;
}

const pendingKey = "moraine-checkout-return";

export function rememberCheckout(email: string, url?: URL) {
  try {
    if (url) localStorage.setItem(pendingKey, JSON.stringify({
      email: email.toLowerCase(), path: url.pathname + url.search, expires: Date.now() + 3600000,
    }));
    else localStorage.removeItem(pendingKey);
  } catch {
    // The explicit email redirect still works without shared browser storage.
  }
}

async function resumeCheckout(db: SupabaseClient) {
  try {
    const saved = localStorage.getItem(pendingKey);
    if (!saved) return;
    const pending = JSON.parse(saved);
    if (!(Date.now() < pending.expires)) {
      localStorage.removeItem(pendingKey);
      return;
    }
    const target = new URL(pending.path, location.origin);
    if (target.origin !== location.origin || target.pathname !== "/checkout") return;
    const { data } = await db.auth.getUser();
    if (!data.user?.email || data.user.email.toLowerCase() !== pending.email) return;
    if (localStorage.getItem(pendingKey) !== saved) return;
    localStorage.removeItem(pendingKey);
    if (location.pathname !== "/checkout" || !location.search) {
      location.replace(target.pathname + target.search);
    }
  } catch {
    // The original checkout tab also receives the session through Supabase.
  }
}
