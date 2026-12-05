"use client";

import { createContext, useContext } from "react";
import type { Product } from "@/data/products";

const CatalogContext = createContext<Product[]>([]);
export function CatalogProvider({ value, children }: { value: Product[]; children: React.ReactNode }) {
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
export const useCatalog = () => useContext(CatalogContext);
