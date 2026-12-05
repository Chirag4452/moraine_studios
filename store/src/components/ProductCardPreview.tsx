"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Product } from "@/data/products";
import { ProductVisual } from "./ProductVisual";

export const CollectionPreviewContext = createContext({ openView: false, paused: false });
const PREVIEW_INTERVAL_MS = 4000;
const listeners = new Set<() => void>();
let beat = 0;
let timer: number | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === undefined) {
    timer = window.setInterval(() => {
      beat++;
      listeners.forEach(notify => notify());
    }, PREVIEW_INTERVAL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

const idleSubscribe = () => () => {};
const readBeat = () => beat;
const initialBeat = () => 0;

export function ProductCardPreview({ product, imageSizes, autoPlay = false }: { product: Product; imageSizes?: string; autoPlay?: boolean }) {
  const count = product.gallery?.length || 1;
  const [active, setActive] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [previous, setPrevious] = useState<number | null>(null);
  const [requested, setRequested] = useState<number | null>(null);
  const { openView, paused } = useContext(CollectionPreviewContext);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());
  const [failed, setFailed] = useState<Set<number>>(() => new Set());
  function neighbor(from: number, direction: number) {
    for (let step = 1; step < count; step++) {
      const index = (from + direction * step + count) % count;
      if (!failed.has(index)) return index;
    }
    return from;
  }
  const running = autoPlay && visible && pageVisible && !paused && !focused && !dragging;
  const select = (direction: number) => {
    const from = requested ?? active;
    if (autoPlay && indices.length) {
      const position = indices.indexOf(from);
      setRequested(indices[(Math.max(0, position) + direction + indices.length) % indices.length]);
    } else {
      setRequested(neighbor(from, direction));
    }
  };

  useEffect(() => {
    if (!autoPlay) return;
    const updateVisibility = () => setPageVisible(!document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
    if (area.current) observer.observe(area.current);
    return () => {
      document.removeEventListener("visibilitychange", updateVisibility);
      observer.disconnect();
    };
  }, [autoPlay]);

  const tick = useSyncExternalStore(running ? subscribe : idleSubscribe, readBeat, initialBeat);
  const desiredView = openView || hovered ? "Fully open" : "Closed";
  const indices = product.gallery?.flatMap((item, index) =>
    item.view === desiredView && !failed.has(index) ? [index] : []) ?? [];
  function scheduledIndex(step: number) {
    return indices.length ? indices[step % indices.length] : step % count;
  }
  // Keep the same wallpaper when switching pose while playback is paused.
  let stationary = active;
  if (autoPlay && indices.length && !indices.includes(active)) {
    const paired = product.gallery?.[active]?.view === "Closed" ? active + 1 : active - 1;
    stationary = indices.includes(paired) ? paired : indices[0];
  }
  const target = requested ?? (running ? scheduledIndex(tick) : stationary);
  const upcoming = running ? scheduledIndex(tick + 1) : null;
  const [prefetched, setPrefetched] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    setPrefetched(old => {
      if (old.has(target) && (upcoming === null || old.has(upcoming))) return old;
      const indices = new Set(old).add(target);
      if (upcoming !== null) indices.add(upcoming);
      return indices;
    });
  }, [target, upcoming]);
  useEffect(() => {
    if (loaded.has(target) && target !== active) {
      setPrevious(active);
      setActive(target);
    }
    if (requested !== null && (loaded.has(target) || failed.has(target))) setRequested(null);
  }, [target, requested, active, loaded, failed]);

  return <div className="group/preview relative h-full w-full"
    onPointerEnter={event => {
      if (event.pointerType !== "mouse") return;
      setHovered(true);

    }} onPointerLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div ref={area} className="relative h-full w-full touch-pan-y overflow-hidden"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        moved.current = false;
        setDragging(true);
        gesture.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={event => {
        if (gesture.current && Math.abs(event.clientX - gesture.current.x) > 8) {
          moved.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }}
      onPointerUp={event => {
        const start = gesture.current;
        gesture.current = null;
        setDragging(false);
        if (!start) return;
        const dx = event.clientX - start.x;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - start.y)) select(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => { gesture.current = null; setDragging(false); }}
      onPointerLeave={() => { if (!moved.current) { gesture.current = null; setDragging(false); } }}
      onDragStart={event => event.preventDefault()}
      onClickCapture={event => { if (moved.current && event.detail !== 0) { event.preventDefault(); event.stopPropagation(); } }}>
      <Link href={`/products/${product.slug}`} draggable={false}
        aria-label={`View ${product.title}, ${product.gallery?.[active]?.label ?? "preview"}`}
        className="relative block h-full w-full focus-visible:outline">
        {Array.from(new Set([active, previous, target, upcoming, ...Array.from(prefetched)])).map(i => i === null ? null : (
          <div key={i} aria-hidden={i !== active}
            className={`absolute inset-0 ${i === active ? "z-10" : i === previous ? "z-0" : "invisible"} ${i === active && previous !== null ? "preview-crossfade" : ""}`}>
            <ProductVisual product={product} index={i} sizes={imageSizes} loading={i === active ? "lazy" : "eager"}
              onLoad={() => setLoaded(old => old.has(i) ? old : new Set(old).add(i))}
              onError={() => setFailed(old => new Set(old).add(i))} />
          </div>
        ))}
      </Link>
    </div>
    {count > 1 && <>
      {([-1, 1] as const).map(direction => <button key={direction} type="button" onClick={() => select(direction)}
        aria-label={`${direction < 0 ? "Previous" : "Next"} preview of ${product.title}`}
        className={`absolute ${direction < 0 ? "left-2" : "right-2"} top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/75 text-neutral-700 md:opacity-0 md:group-hover/preview:opacity-100 md:group-focus-within/preview:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-500 transition-opacity duration-150 motion-reduce:transition-none`}>
        {direction < 0 ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
      </button>)}
      <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-2 py-1 text-[10px] text-neutral-600">{active + 1} / {count}</span>
    </>}
  </div>;
}
