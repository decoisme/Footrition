"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { TargetIcon } from "@/components/icons";
import { CATEGORY_META } from "@/lib/foodData";
import { fmt } from "@/lib/analysis";
import { useDash } from "./store";
import { CardHeader, ClassChip } from "./ui";

export function CompositionCard() {
  const { analysis: a, focus, setHovered, isolated, toggleIsolate, diet } = useDash();
  const [tip, setTip] = useState<{ id: number; x: number } | null>(null);

  const classes = a?.classes ?? [];
  // Garis porsi ideal: proporsi sayuran & serat ideal ≈ 50% piring (model "Isi Piringku")
  const vegShare = classes.filter((c) => c.category === "fiber").reduce((s, c) => s + c.sharePct, 0);
  const idealMarker = 50;
  const tipStat = tip ? classes.find((c) => c.id === tip.id) : undefined;

  return (
    <section className="card-l1 p-5 flex flex-col">
      <CardHeader
        icon={<TargetIcon size={15} />}
        title="Proporsi Komposisi Segmen Piring"
        subtitle={`Distribusi luas piksel per kelas · target diet: ${diet.name}`}
      />

      {/* Legend interaktif */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {classes.map((c) => {
          const active = focus === c.id;
          return (
            <button
              key={c.id}
              onMouseEnter={() => setHovered(c.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => toggleIsolate(c.id)}
              className="group flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border transition-all"
              style={{
                borderColor: active ? `${c.hex}80` : "#1F1F24",
                background: active ? `${c.hex}14` : "#0E0E11",
                opacity: focus !== null && !active ? 0.45 : 1,
              }}
            >
              <ClassChip hex={c.hex} category={c.category} size={13} />
              <span className="text-[11.5px] text-zinc-200">{c.name}</span>
              <span className="num text-[11px] text-zinc-400">{fmt.pct(c.sharePct)}</span>
              {isolated === c.id && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </button>
          );
        })}
      </div>

      {/* Segmented stacked progress bar */}
      <div className="relative pt-5 pb-1">
        <div
          className="absolute top-0 flex flex-col items-center -translate-x-1/2 pointer-events-none"
          style={{ left: `${idealMarker}%` }}
        >
          <span className="text-[9.5px] text-zinc-400 whitespace-nowrap">Porsi ideal sayur</span>
        </div>
        <div className="relative flex h-9 gap-[2px] rounded-lg overflow-visible" onMouseLeave={() => setTip(null)}>
          {classes.map((c, i) => {
            const active = focus === c.id;
            return (
              <motion.div
                key={`${a?.id}-${c.id}`}
                initial={{ flexGrow: 0 }}
                animate={{ flexGrow: c.sharePct }}
                transition={{ duration: 0.9, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                onMouseEnter={(e) => {
                  setHovered(c.id);
                  const parent = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
                  const r = e.currentTarget.getBoundingClientRect();
                  setTip({ id: c.id, x: ((r.left + r.width / 2 - parent.left) / parent.width) * 100 });
                }}
                onMouseLeave={() => setHovered(null)}
                onClick={() => toggleIsolate(c.id)}
                className={`relative h-full basis-0 min-w-[3px] cursor-pointer transition-[opacity,filter] ${
                  i === 0 ? "rounded-l-lg" : ""
                } ${i === classes.length - 1 ? "rounded-r-lg" : ""}`}
                style={{
                  background: `linear-gradient(180deg, ${c.hex}, ${c.hex}B0)`,
                  opacity: focus !== null && !active ? 0.25 : 1,
                  boxShadow: active ? `0 0 0 1px #fff, 0 0 18px ${c.hex}` : "inset 0 1px 0 rgba(255,255,255,0.25)",
                  zIndex: active ? 2 : 1,
                }}
              />
            );
          })}
          {/* Penanda porsi ideal */}
          <div
            className="absolute -top-1 -bottom-1 w-[2px] bg-white rounded-full z-10 pointer-events-none shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            style={{ left: `${idealMarker}%` }}
          />
          <AnimatePresence>
            {tipStat && tip && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="absolute bottom-[calc(100%+10px)] z-20 glass rounded-lg px-3 py-2 -translate-x-1/2 pointer-events-none w-[180px]"
                style={{ left: `${Math.min(85, Math.max(15, tip.x))}%` }}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 rounded-full" style={{ background: tipStat.hex }} />
                  <span className="text-[11.5px] font-semibold text-zinc-100">{tipStat.name}</span>
                </div>
                <div className="grid grid-cols-2 text-[10.5px] gap-y-0.5">
                  <span className="text-zinc-500">Luas piksel</span>
                  <span className="num text-right text-zinc-200">{fmt.int(tipStat.pixels)} px</span>
                  <span className="text-zinc-500">Porsi piring</span>
                  <span className="num text-right text-zinc-200">{fmt.pct(tipStat.sharePct, 2)}</span>
                  <span className="text-zinc-500">Kategori</span>
                  <span className="text-right text-zinc-200">{CATEGORY_META[tipStat.category].short}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="num flex justify-between text-[9.5px] text-zinc-600 mt-1.5">
          <span>0%</span>
          <span>25%</span>
          <span>50%</span>
          <span>75%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Ringkasan kategori */}
      <div className="grid grid-cols-5 gap-1.5 mt-3">
        {(Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[]).map((cat) => {
          const share = classes.filter((c) => c.category === cat).reduce((s, c) => s + c.sharePct, 0);
          return (
            <div key={cat} className="card-l2 px-2 py-1.5">
              <div className="flex items-center gap-1 text-[9.5px] text-zinc-500 truncate">
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CATEGORY_META[cat].hex }} />
                {CATEGORY_META[cat].short}
              </div>
              <div className="num text-[12px] text-zinc-200 mt-0.5">{fmt.pct(share)}</div>
            </div>
          );
        })}
      </div>

      <p className="mt-auto pt-4 text-[10.5px] leading-relaxed text-zinc-500 border-t border-[#1F1F24] mt-4">
        <span className="text-zinc-400 font-medium">Metode:</span> rasio = piksel kelas ÷ total piksel makanan
        (latar &amp; piring dikecualikan) pada peta prediksi argmax SegFormer setelah upsampling bilinear. Garis putih
        menandai porsi ideal sayur &amp; serat ±50% piring — saat ini{" "}
        <span className="num text-zinc-300">{fmt.pct(vegShare)}</span>.
      </p>
    </section>
  );
}
