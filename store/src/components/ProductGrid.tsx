"use client";

import React from "react";
import { Product } from "@/data/products";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: Product[];
}

export function ProductGrid({ products }: ProductGridProps) {
  return (
    <div className="w-full">
      {products.length === 0 ? (
        <div className="py-24 text-center flex flex-col items-center justify-center gap-2">
          <p className="text-sm font-medium text-neutral-800">
            No products found.
          </p>
          <p className="text-xs text-neutral-400">
            Try adjusting your filters.
          </p>
        </div>
      ) : (
        <div className="collection-grid grid grid-cols-2 lg:grid-cols-5 gap-x-4 gap-y-8">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              autoPlayPreview
              interactivePreview={(product.gallery?.length ?? 0) > 1}
              imageSizes="(min-width: 2000px) 360px, (min-width: 1024px) calc((100vw - 200px) / 5), (min-width: 840px) and (orientation: landscape) calc((100vw - 108px) / 4), 46vw"
            />
          ))}
        </div>
      )}
    </div>
  );
}
