"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { Product } from "@/data/products";
import { ProductCardPreview } from "./ProductCardPreview";
import { ProductVisual } from "./ProductVisual";
import { useCurrency } from "@/context/CurrencyContext";

interface ProductCardProps {
  product: Product;
  interactivePreview?: boolean;
  imageSizes?: string;
  autoPlayPreview?: boolean;
}

export function ProductCard({ product, interactivePreview = false, imageSizes, autoPlayPreview = false }: ProductCardProps) {
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="product-card group flex flex-col w-full text-left"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Area */}
      <div className={`product-card-media relative block w-full aspect-square overflow-hidden bg-[#f0f0f0] ${interactivePreview ? "rounded-md" : "rounded-none"}`}>
        {interactivePreview ? <ProductCardPreview product={product} imageSizes={imageSizes} autoPlay={autoPlayPreview} /> : <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <ProductVisual product={product} isHovered={isHovered} sizes={imageSizes} />
        </Link>}

        <button
          type="button"
          aria-label={`Add ${product.title} to cart`}
          onClick={() => addToCart(product)}
          className="card-quick-add absolute bottom-2 right-2 z-20 inline-flex h-11 min-w-11 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span aria-hidden="true" className="relative">
            <ShoppingBag size={18} />
            <Plus size={11} strokeWidth={2.5} className="absolute -bottom-0.5 -right-1 rounded-full bg-white" />
          </span>
          <span className="card-quick-add-label">Add</span>
        </button>

        {/* Badges */}
        {product.isBestSeller && (
          <div className="product-card-bestseller pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-10">
            <span className="bg-white text-black text-[10px] font-semibold tracking-[0.06em] uppercase px-3 py-1 rounded-sm shadow-sm">
              BEST SELLER
            </span>
          </div>
        )}

        {product.isSale && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-10">
            <span className="bg-red-500 text-white text-[10px] font-semibold tracking-[0.04em] uppercase px-2.5 py-1 rounded-sm">
              SALE
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="product-card-info pt-3 pb-1 flex flex-col gap-0.5">
        <Link
          href={`/products/${product.slug}`}
          className="text-[13px] font-normal text-neutral-900 hover:text-neutral-600 transition-colors leading-snug"
        >
          {product.title}
        </Link>

        {product.summary && <p className="mt-1 text-sm leading-relaxed text-neutral-600">{product.summary}</p>}

        <div className="flex items-center gap-2">
          {product.isSale && product.compareAtPrice ? (
            <>
              <span className="text-[13px] text-red-600 font-normal">
                {formatPrice(product.price)}
              </span>
              <span className="text-[13px] text-neutral-400 line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            </>
          ) : (
            <span className="text-[13px] text-neutral-600 font-normal">
              {formatPrice(product.price)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
