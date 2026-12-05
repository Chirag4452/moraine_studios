"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useCatalog } from "@/context/CatalogContext";
import { FilterBar } from "@/components/FilterBar";
import { CollectionPreviewContext } from "@/components/ProductCardPreview";
import { ProductGrid } from "@/components/ProductGrid";

interface CollectionPageProps {
  params: {
    handle: string;
  };
  searchParams?: {
    sort?: string;
  };
}

export default function CollectionPage({ params, searchParams }: CollectionPageProps) {
  const products = useCatalog();
  const [openView, setOpenView] = useState(false);
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setPaused(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  const collectionTitle =
    params.handle === "wallpapers"
      ? "Wallpapers"
      : params.handle
          .split("-")
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(" ");

  const [currentSort, setCurrentSort] = useState<string>(searchParams?.sort || "featured");

  const sortedProducts = useMemo(() => {
    const list = [...products];

    switch (currentSort) {
      case "best-selling":
        list.sort((a, b) => (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0));
        break;
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "title-asc":
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "title-desc":
        list.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "featured":
      default:
        list.sort((a, b) => Number(!!b.isFeatured) - Number(!!a.isFeatured));
        break;
    }

    return list;
  }, [products, currentSort]);

  return (
    <div className="w-full min-h-screen">
      <div className="collection-shell max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Page Title */}
        <div className="collection-heading pt-10 pb-6">
          <h1 className="text-[2rem] sm:text-[2.5rem] font-semibold tracking-normal text-black leading-tight">
            {collectionTitle}
          </h1>
        </div>

        {/* Filter Bar */}
        <FilterBar
          openView={openView} paused={paused}
          onToggleView={() => setOpenView(value => !value)}
          onTogglePlayback={() => setPaused(value => !value)}
          productCount={sortedProducts.length}
          currentSort={currentSort}
          onSortChange={setCurrentSort}
        />

        {/* Product Grid */}
        <div className="collection-results mt-6 mb-16">
          <CollectionPreviewContext.Provider value={{ openView, paused }}>
            <ProductGrid products={sortedProducts} />
          </CollectionPreviewContext.Provider>
        </div>
      </div>
    </div>
  );
}
