"use client";

import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CloseIcon,
  CrosshairIcon,
  FeatureXRayIcon,
  LockIcon,
  MaskOnlyIcon,
  MaskOverlayIcon,
  MinusIcon,
  PhotoIcon,
  PlusIcon,
  ResetIcon,
  SplitCompareIcon,
  ThermalHeatmapIcon,
  VectorContourIcon,
} from "@/components/icons";
import { INFERNO_LUT, THERMAL_CSS, THERMAL_LUT } from "@/lib/analysis";
import type { ViewMode } from "@/lib/types";
import { useDash } from "./store";

const MODES: { id: ViewMode; label: string; Icon: (p: { size?: number }) => React.JSX.Element }[] = [
  { id: "overlay", label: "Overlay Mask", Icon: MaskOverlayIcon },
  { id: "heatmap", label: "Confidence Heatmap", Icon: ThermalHeatmapIcon },
  { id: "xray", label: "Feature Map X-Ray", Icon: FeatureXRayIcon },
  { id: "mask", label: "Hanya Mask", Icon: MaskOnlyIcon },
  { id: "original", label: "Foto Asli", Icon: PhotoIcon },
];

const STAGE_INFO = [
  { name: "Stage 0", desc: "Tepi & tekstur halus · 1/4" },
  { name: "Stage 1", desc: "Pola tekstur menengah · 1/8" },
  { name: "Stage 2", desc: "Bagian objek · 1/16" },
  { name: "Stage 3", desc: "Semantik global · 1/32" },
];

interface ViewState {
  s: number;
  x: number;
  y: number;
}

export function Viewport() {
  const {
    analysis: a,
    focus,
    setHovered,
    isolated,
    toggleIsolate,
    viewMode,
    setViewMode,
    stage,
    setStage,
    opacity,
    setOpacity,
    contour,
    setContour,
    compare,
    setCompare,
    scanKey,
    loading,
  } = useDash();

  const containerRef = useRef<HTMLDivElement>(null);
  const imageLayerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const contourRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);

  const [view, setView] = useState<ViewState>({ s: 1, x: 0, y: 0 });
  const [split, setSplit] = useState(0.5);
  const [cursor, setCursor] = useState<{ sx: number; sy: number; ix: number; iy: number } | null>(null);
  const [hoverMode, setHoverMode] = useState<string | null>(null);
  const drag = useRef<{ mode: "pan" | "split"; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const revealControls = useAnimationControls();

  const colorMap = useMemo(() => {
    const m = new Map<number, [number, number, number]>();
    a?.classes.forEach((c) => m.set(c.id, c.rgb));
    return m;
  }, [a]);

  const classById = useMemo(() => {
    const m = new Map<number, NonNullable<typeof a>["classes"][number]>();
    a?.classes.forEach((c) => m.set(c.id, c));
    return m;
  }, [a]);

  /* ------------------------- Render lapisan overlay ------------------------- */
  useEffect(() => {
    const cv = overlayRef.current;
    if (!cv || !a) return;
    const { width: w, height: h, mask, conf } = a;
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    if (viewMode === "original") return;

    const img = ctx.createImageData(w, h);
    const px = img.data;
    const op = opacity;
    const sm = a.stages[stage];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const o = i * 4;
        const c = mask[i];
        const dimmed = focus !== null && c !== focus;
        let r = 0,
          g = 0,
          b = 0,
          al = 0;

        if (viewMode === "overlay") {
          if (c && !dimmed) {
            const col = colorMap.get(c);
            if (col) {
              [r, g, b] = col;
              al = op * 0.78;
            }
          }
        } else if (viewMode === "mask") {
          if (c) {
            const col = colorMap.get(c) ?? [120, 120, 120];
            [r, g, b] = col;
            al = op;
          } else {
            r = 14;
            g = 14;
            b = 17;
            al = Math.max(op, 0.85);
          }
        } else if (viewMode === "heatmap") {
          const v = conf[i];
          r = THERMAL_LUT[v * 3];
          g = THERMAL_LUT[v * 3 + 1];
          b = THERMAL_LUT[v * 3 + 2];
          al = op * 0.85;
        } else if (viewMode === "xray" && sm) {
          // bilinear sampling peta aktivasi
          const fx = (x / w) * sm.w - 0.5;
          const fy = (y / h) * sm.h - 0.5;
          const x0 = Math.max(0, Math.min(sm.w - 1, Math.floor(fx)));
          const y0 = Math.max(0, Math.min(sm.h - 1, Math.floor(fy)));
          const x1 = Math.min(sm.w - 1, x0 + 1);
          const y1 = Math.min(sm.h - 1, y0 + 1);
          const tx = Math.max(0, Math.min(1, fx - x0));
          const ty = Math.max(0, Math.min(1, fy - y0));
          const v =
            sm.data[y0 * sm.w + x0] * (1 - tx) * (1 - ty) +
            sm.data[y0 * sm.w + x1] * tx * (1 - ty) +
            sm.data[y1 * sm.w + x0] * (1 - tx) * ty +
            sm.data[y1 * sm.w + x1] * tx * ty;
          const vi = Math.round(v);
          r = INFERNO_LUT[vi * 3];
          g = INFERNO_LUT[vi * 3 + 1];
          b = INFERNO_LUT[vi * 3 + 2];
          al = op * 0.9;
        }

        if (dimmed) {
          // backdrop dim: gelapkan area selain kelas fokus
          const k = viewMode === "overlay" ? 0 : 0.18;
          r *= k;
          g *= k;
          b *= k;
          al = Math.max(al, 0.66);
        }
        px[o] = r;
        px[o + 1] = g;
        px[o + 2] = b;
        px[o + 3] = al * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [a, viewMode, stage, opacity, focus, colorMap]);

  /* --------------------------- Kontur vektor (semua) --------------------------- */
  useEffect(() => {
    const cv = contourRef.current;
    if (!cv || !a) return;
    cv.width = a.width;
    cv.height = a.height;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, a.width, a.height);
    if (!contour) return;
    const img = ctx.createImageData(a.width, a.height);
    const px = img.data;
    for (let i = 0; i < a.edges.length; i++) {
      const c = a.edges[i];
      if (!c) continue;
      const col = colorMap.get(c);
      if (!col) continue;
      const faded = focus !== null && c !== focus;
      px[i * 4] = Math.min(255, col[0] + 60);
      px[i * 4 + 1] = Math.min(255, col[1] + 60);
      px[i * 4 + 2] = Math.min(255, col[2] + 60);
      px[i * 4 + 3] = faded ? 50 : 235;
    }
    ctx.putImageData(img, 0, 0);
  }, [a, contour, focus, colorMap]);

  /* ------------------------ Kontur bercahaya (fokus) ------------------------ */
  useEffect(() => {
    const cv = glowRef.current;
    if (!cv || !a) return;
    cv.width = a.width;
    cv.height = a.height;
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, a.width, a.height);
    if (focus === null) return;
    const w = a.width;
    const img = ctx.createImageData(a.width, a.height);
    const px = img.data;
    for (let i = 0; i < a.edges.length; i++) {
      if (a.edges[i] !== focus) continue;
      // dilasi 3x3 agar garis lebih tegas
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy * w + dx;
          if (j < 0 || j >= a.edges.length) continue;
          px[j * 4] = 255;
          px[j * 4 + 1] = 255;
          px[j * 4 + 2] = 255;
          px[j * 4 + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [a, focus]);

  /* --------------------------- Animasi laser scan --------------------------- */
  useEffect(() => {
    revealControls.set({ clipPath: "inset(0% 0% 100% 0%)" });
    revealControls.start({
      clipPath: "inset(0% 0% 0% 0%)",
      transition: { duration: 1.25, ease: [0.65, 0, 0.35, 1] },
    });
  }, [scanKey, revealControls]);

  /* ------------------------------ Pan & zoom ------------------------------ */
  const clampView = useCallback((v: ViewState): ViewState => {
    const el = containerRef.current;
    if (!el) return v;
    const W = el.clientWidth;
    const H = el.clientHeight;
    const s = Math.min(8, Math.max(1, v.s));
    return {
      s,
      x: Math.min(0, Math.max(W * (1 - s), v.x)),
      y: Math.min(0, Math.max(H * (1 - s), v.y)),
    };
  }, []);

  const zoomAt = useCallback(
    (factor: number, cx?: number, cy?: number) => {
      const el = containerRef.current;
      if (!el) return;
      const px = cx ?? el.clientWidth / 2;
      const py = cy ?? el.clientHeight / 2;
      setView((v) => {
        const ns = Math.min(8, Math.max(1, v.s * factor));
        const k = ns / v.s;
        return clampView({ s: ns, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
      });
    },
    [clampView],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.14 : 1 / 1.14, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  useEffect(() => setView({ s: 1, x: 0, y: 0 }), [a?.id]);

  /* --------------------------- Inspektor piksel --------------------------- */
  const inspect = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      const layer = imageLayerRef.current;
      if (!el || !layer || !a) return;
      const cr = el.getBoundingClientRect();
      const lr = layer.getBoundingClientRect();
      const ix = Math.floor(((clientX - lr.left) / lr.width) * a.width);
      const iy = Math.floor(((clientY - lr.top) / lr.height) * a.height);
      if (ix < 0 || iy < 0 || ix >= a.width || iy >= a.height) {
        setCursor(null);
        setHovered(null);
        return;
      }
      setCursor({ sx: clientX - cr.left, sy: clientY - cr.top, ix, iy });
      const c = a.mask[iy * a.width + ix];
      setHovered(c || null);
    },
    [a, setHovered],
  );

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = drag.current;
      const el = containerRef.current;
      if (!d || !el) return;
      if (d.mode === "split") {
        const r = el.getBoundingClientRect();
        setSplit(Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width)));
        return;
      }
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
      setView((v) => clampView({ s: v.s, x: d.ox + dx, y: d.oy + dy }));
    };
    const onUp = () => {
      setTimeout(() => (drag.current = null), 0);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [clampView]);

  if (!a) {
    return <div className="aspect-[4/3] card-l2 animate-pulse" />;
  }

  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
  const clip = compare ? `inset(0 ${(1 - split) * 100}% 0 0)` : "none";
  const cursorIdx = cursor ? cursor.iy * a.width + cursor.ix : -1;
  const cursorClass = cursorIdx >= 0 ? a.mask[cursorIdx] : 0;
  const cursorStat = cursorClass ? classById.get(cursorClass) : undefined;
  const cursorConf = cursorIdx >= 0 ? a.conf[cursorIdx] / 255 : 0;
  const sx = a.origWidth / a.width;
  const sy = a.origHeight / a.height;
  const focusStat = focus !== null ? classById.get(focus) : undefined;
  const isolatedStat = isolated !== null ? classById.get(isolated) : undefined;

  return (
    <div className="relative select-none">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden rounded-[10px] border border-[#1F1F24] bg-[#060608]"
        style={{ aspectRatio: `${a.width} / ${a.height}`, cursor: drag.current?.mode === "pan" ? "grabbing" : "crosshair" }}
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest("[data-hud]")) return;
          drag.current = { mode: "pan", sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y, moved: false };
        }}
        onMouseMove={(e) => {
          if ((e.target as HTMLElement).closest("[data-hud]")) {
            setCursor(null);
            return;
          }
          if (drag.current?.mode !== "split") inspect(e.clientX, e.clientY);
        }}
        onMouseLeave={() => {
          setCursor(null);
          setHovered(null);
        }}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("[data-hud]")) return;
          if (drag.current?.moved) return;
          if (cursorClass) toggleIsolate(cursorClass);
        }}
        onDoubleClick={() => setView({ s: 1, x: 0, y: 0 })}
      >
        {/* Lapisan foto asli */}
        <div
          ref={imageLayerRef}
          className="absolute inset-0 origin-top-left will-change-transform"
          style={{ transform }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.photoUrl} alt={a.fileName} draggable={false} className="absolute inset-0 w-full h-full object-cover" />
        </div>

        {/* Lapisan segmentasi (split + progressive reveal) */}
        <div className="absolute inset-0" style={{ clipPath: clip }}>
          <motion.div className="absolute inset-0" animate={revealControls}>
            <div className="absolute inset-0 origin-top-left will-change-transform" style={{ transform }}>
              <canvas ref={overlayRef} className="absolute inset-0 w-full h-full" />
              <canvas ref={contourRef} className="absolute inset-0 w-full h-full" style={{ imageRendering: "pixelated" }} />
            </div>
          </motion.div>
        </div>

        {/* Kontur bercahaya kelas fokus (selalu terlihat penuh) */}
        <div className="absolute inset-0 origin-top-left pointer-events-none" style={{ transform }}>
          <canvas
            ref={glowRef}
            className="absolute inset-0 w-full h-full transition-opacity duration-200"
            style={{
              opacity: focus !== null ? 1 : 0,
              filter: focusStat
                ? `drop-shadow(0 0 2px ${focusStat.hex}) drop-shadow(0 0 6px ${focusStat.hex}) drop-shadow(0 0 12px ${focusStat.hex})`
                : undefined,
            }}
          />
        </div>

        {/* Laser scan sweep */}
        <AnimatePresence>
          <motion.div
            key={`laser-${scanKey}-${loading}`}
            className="absolute left-0 right-0 h-[2px] pointer-events-none z-10"
            style={{
              background: "linear-gradient(90deg, transparent, #38BDF8 15%, #E0F2FE 50%, #38BDF8 85%, transparent)",
              boxShadow: "0 0 12px 2px rgba(56,189,248,0.75), 0 0 40px 8px rgba(56,189,248,0.25)",
            }}
            initial={{ top: "0%", opacity: 1 }}
            animate={{ top: "100%", opacity: [1, 1, 0] }}
            transition={
              loading
                ? { duration: 1.1, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }
                : { duration: 1.25, ease: [0.65, 0, 0.35, 1], opacity: { duration: 1.25, times: [0, 0.85, 1] } }
            }
          >
            <div className="absolute left-0 right-0 bottom-full h-16 bg-gradient-to-t from-sky-400/15 to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* Crosshair */}
        {cursor && !drag.current && (
          <>
            <div className="absolute top-0 bottom-0 w-px bg-white/25 pointer-events-none z-10" style={{ left: cursor.sx }} />
            <div className="absolute left-0 right-0 h-px bg-white/25 pointer-events-none z-10" style={{ top: cursor.sy }} />
          </>
        )}

        {/* Split slider */}
        {compare && (
          <>
            <div
              data-hud
              className="absolute top-0 bottom-0 z-20 w-6 -ml-3 cursor-ew-resize group"
              style={{ left: `${split * 100}%` }}
              onMouseDown={(e) => {
                e.stopPropagation();
                drag.current = { mode: "split", sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, moved: true };
              }}
            >
              <div className="absolute left-1/2 top-0 bottom-0 w-[2px] -ml-px bg-white shadow-[0_0_10px_rgba(255,255,255,0.7)]" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full glass grid place-items-center text-white group-hover:scale-110 transition-transform">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
                </svg>
              </div>
            </div>
            <span className="absolute bottom-12 z-10 text-[10px] font-medium px-2 py-1 rounded-md glass text-zinc-200 pointer-events-none" style={{ left: `calc(${split * 100}% - 86px)` }}>
              Segmentasi
            </span>
            <span className="absolute bottom-12 z-10 text-[10px] font-medium px-2 py-1 rounded-md glass text-zinc-200 pointer-events-none" style={{ left: `calc(${split * 100}% + 10px)` }}>
              Foto Asli
            </span>
          </>
        )}

        {/* HUD dock mode tampilan */}
        <div data-hud className="absolute top-3 left-3 z-30 flex flex-col gap-2">
          <div className="glass rounded-xl p-1 flex items-center gap-0.5">
            {MODES.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setViewMode(id)}
                onMouseEnter={() => setHoverMode(label)}
                onMouseLeave={() => setHoverMode(null)}
                className={`relative w-8 h-8 grid place-items-center rounded-lg transition-colors ${
                  viewMode === id ? "text-sky-300" : "text-zinc-400 hover:text-zinc-100"
                }`}
                aria-label={label}
              >
                {viewMode === id && (
                  <motion.span
                    layoutId="hud-mode"
                    className="absolute inset-0 rounded-lg bg-sky-400/15 border border-sky-400/30"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  />
                )}
                <span className="relative">
                  <Icon size={17} />
                </span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={hoverMode ?? MODES.find((m) => m.id === viewMode)!.label}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="glass rounded-lg px-2 py-1 text-[10.5px] text-zinc-300 w-fit"
            >
              {hoverMode ?? MODES.find((m) => m.id === viewMode)!.label}
            </motion.div>
          </AnimatePresence>
          {viewMode === "xray" && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass rounded-xl p-1 flex flex-col gap-0.5 w-[190px]"
            >
              {STAGE_INFO.map((s, i) => (
                <button
                  key={s.name}
                  onClick={() => setStage(i)}
                  className={`relative text-left px-2 py-1.5 rounded-lg transition-colors ${
                    stage === i ? "text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {stage === i && (
                    <motion.span layoutId="hud-stage" className="absolute inset-0 rounded-lg bg-fuchsia-400/10 border border-fuchsia-400/30" />
                  )}
                  <span className="relative flex items-center justify-between">
                    <span className="text-[11px] font-medium">{s.name}</span>
                    <span className="num text-[9.5px] text-zinc-500">
                      {a.stages[i] ? `${a.stages[i].shape.join("×")}` : "—"}
                    </span>
                  </span>
                  <span className="relative block text-[9.5px] text-zinc-500">{s.desc}</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>

        {/* Kontrol zoom & toggle */}
        <div data-hud className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2">
          <div className="glass rounded-xl p-1 flex items-center gap-0.5">
            <HudBtn label="Perbesar" onClick={() => zoomAt(1.4)}>
              <PlusIcon size={15} />
            </HudBtn>
            <HudBtn label="Perkecil" onClick={() => zoomAt(1 / 1.4)}>
              <MinusIcon size={15} />
            </HudBtn>
            <HudBtn label="Reset" onClick={() => setView({ s: 1, x: 0, y: 0 })}>
              <ResetIcon size={15} />
            </HudBtn>
            <span className="num text-[10px] text-zinc-400 px-1.5 w-11 text-center">{Math.round(view.s * 100)}%</span>
          </div>
          <div className="glass rounded-xl p-1 flex items-center gap-0.5">
            <HudBtn label="Bandingkan (Split)" active={compare} onClick={() => setCompare(!compare)}>
              <SplitCompareIcon size={16} />
            </HudBtn>
            <HudBtn label="Kontur Tepi" active={contour} onClick={() => setContour(!contour)}>
              <VectorContourIcon size={16} />
            </HudBtn>
          </div>
        </div>

        {/* Opacity slider */}
        <div data-hud className="absolute bottom-3 left-3 z-30 glass rounded-xl px-3 py-2 flex items-center gap-3">
          <span className="text-[10.5px] text-zinc-400">Opacity</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(opacity * 100)}
            onChange={(e) => setOpacity(Number(e.target.value) / 100)}
            className="hud-range w-24"
            style={{ ["--val" as string]: `${opacity * 100}%` }}
            aria-label="Transparansi lapisan"
          />
          <span className="num text-[10.5px] text-zinc-200 w-8 text-right">{Math.round(opacity * 100)}%</span>
        </div>

        {/* Skala gradien */}
        {(viewMode === "heatmap" || viewMode === "xray") && (
          <div data-hud className="absolute bottom-3 right-3 z-30 glass rounded-xl px-3 py-2 w-[180px]">
            <div className="flex justify-between text-[9.5px] text-zinc-400 mb-1">
              <span>{viewMode === "heatmap" ? "Probabilitas" : "Aktivasi"}</span>
              <span className="num">{viewMode === "xray" ? STAGE_INFO[stage].name : "softmax"}</span>
            </div>
            <div
              className="h-2 rounded-full"
              style={{
                background:
                  viewMode === "heatmap"
                    ? THERMAL_CSS
                    : "linear-gradient(90deg,#000004,#420A68 25%,#932667 50%,#E55C30 75%,#FCFFA4)",
              }}
            />
            <div className="num flex justify-between text-[9.5px] text-zinc-500 mt-1">
              <span>0.00</span>
              <span>0.50</span>
              <span>1.00</span>
            </div>
          </div>
        )}

        {/* Lencana isolasi */}
        <AnimatePresence>
          {isolatedStat && (
            <motion.button
              data-hud
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={() => toggleIsolate(isolatedStat.id)}
              className="absolute bottom-14 left-3 z-30 glass rounded-lg px-2.5 py-1.5 flex items-center gap-2 text-[11px] text-zinc-200"
            >
              <LockIcon size={13} style={{ color: isolatedStat.hex }} />
              Terisolasi: <b style={{ color: isolatedStat.hex }}>{isolatedStat.name}</b>
              <CloseIcon size={12} className="text-zinc-400" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Tooltip inspektor piksel */}
        {cursor && !drag.current && (
          <div
            className="absolute z-40 pointer-events-none glass rounded-lg px-2.5 py-2 w-[190px]"
            style={{
              left: Math.min(cursor.sx + 16, (containerRef.current?.clientWidth ?? 0) - 200),
              top: Math.min(cursor.sy + 16, (containerRef.current?.clientHeight ?? 0) - 120),
            }}
          >
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 mb-1.5">
              <CrosshairIcon size={12} />
              <span className="num">
                X {Math.round(cursor.ix * sx)} · Y {Math.round(cursor.iy * sy)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: cursorStat?.hex ?? "#52525B" }}
              />
              <span className="text-[12px] font-semibold text-zinc-100 truncate">
                {cursorStat?.name ?? "Latar / Piring"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
              <span className="text-zinc-500">Probabilitas</span>
              <span className="num text-right text-zinc-200">{cursorConf.toFixed(3)}</span>
              <span className="text-zinc-500">Kelas ID</span>
              <span className="num text-right text-zinc-200">{cursorClass}</span>
              <span className="text-zinc-500">Densitas kalori</span>
              <span className="num text-right text-zinc-200">
                {cursorStat ? `${(cursorStat.kcalPerPixel * 1000).toFixed(2)} kkal/kpx` : "—"}
              </span>
            </div>
            <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full" style={{ width: `${cursorConf * 100}%`, background: THERMAL_CSS }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function HudBtn({
  children,
  label,
  onClick,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`w-7 h-7 grid place-items-center rounded-lg transition-colors ${
        active ? "bg-sky-400/15 text-sky-300 border border-sky-400/30" : "text-zinc-400 hover:text-zinc-100 hover:bg-white/5"
      }`}
    >
      {children}
    </button>
  );
}
