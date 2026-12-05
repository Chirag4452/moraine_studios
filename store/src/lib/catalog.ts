import { PRODUCTS, type Product } from "@/data/products";

export async function getCatalog(): Promise<Product[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return PRODUCTS;
  if (!url || !key) throw new Error("Supabase catalog configuration is incomplete");

  const endpoint = new URL("/rest/v1/store_products", url);
  endpoint.searchParams.set("select", "product");
  endpoint.searchParams.set("order", "position,slug");

  const products: Product[] = [];
  const pageSize = 100;
  for (;;) {
    endpoint.searchParams.set("limit", String(pageSize));
    endpoint.searchParams.set("offset", String(products.length));
    const response = await fetch(endpoint, {
      headers: { apikey: key },
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Unable to load the wallpaper catalog");
    const rows: { product: Product }[] = await response.json();
    products.push(...rows.map(row => row.product));
    if (rows.length < pageSize) break;
  }
  if (process.env.NODE_ENV === "development") {
    const draft = PRODUCTS.find(product => product.slug === "reeded-objects-iphone-duo");
    if (draft && !products.some(product => product.slug === draft.slug)) products.unshift(draft);
  }
  return products;
}
