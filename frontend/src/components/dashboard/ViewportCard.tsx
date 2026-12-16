"use client";

import { motion } from "framer-motion";
import { MaskOverlayIcon } from "@/components/icons";
import { THERMAL_CSS, fmt } from "@/lib/analysis";
import { useDash } from "./store";
import { CardHeader, ClassChip } from "./ui";
import { Viewport } from "./Viewport";

export function ViewportCard() {
  const { analysis: a, focus, setHovered, isolated, toggleIsolate } = useDash();

  return (
    <section className="card-l1 p-5 flex flex-col">
      <CardHeader
        icon={<MaskOverlayIcon size={15} />}
        title="Viewport Inspeksi Visual"
        subtitle="Gulir untuk zoom · seret untuk geser · klik segmen untuk mengisolasi kelas"
        right={
          a && (
            <span className="num text-[10.5px] text-zinc-500 px-2 py-1 rounded-md border border-[#1F1F24] bg-[#0E0E11]">
              {a.width}×{a.height} peta
            </span>
          )
        }
      />
      <Viewport />

      <div className="mt-4 card-l2 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#1F1F24] flex items-center justify-between">
          <h4 className="text-[12px] font-semibold text-zinc-200">Rincian Segmen Terdeteksi</h4>
          <span className="text-[10.5px] text-zinc-500">{a?.classes.length ?? 0} kelas aktif</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-zinc-500">
                <th className="text-left font-medium px-4 py-2">Jenis Makanan</th>
                <th className="text-right font-medium px-2 py-2">Area</th>
                <th className="text-right font-medium px-2 py-2">Est. Berat</th>
                <th className="text-right font-medium px-2 py-2">Kalori</th>
                <th className="text-left font-medium px-4 py-2 w-[120px]">Keyakinan</th>
              </tr>
            </thead>
            <tbody>
              {a?.classes.map((c) => {
                const active = focus === c.id;
                const locked = isolated === c.id;
                return (
                  <tr
                    key={c.id}
                    onMouseEnter={() => setHovered(c.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => toggleIsolate(c.id)}
                    className="relative cursor-pointer border-t border-[#1A1A1F] transition-colors"
                    style={{
                      background: active ? `${c.hex}14` : undefined,
                      opacity: focus !== null && !active ? 0.45 : 1,
                    }}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5 relative">
                        {active && (
                          <motion.span
                            layoutId="row-indicator"
                            className="absolute -left-4 top-[-10px] bottom-[-10px] w-[2px]"
                            style={{ background: c.hex, boxShadow: `0 0 8px ${c.hex}` }}
                          />
                        )}
                        <ClassChip hex={c.hex} category={c.category} />
                        <div className="min-w-0">
                          <div className="text-zinc-100 font-medium truncate flex items-center gap-1.5">
                            {c.name}
                            {locked && <span className="text-[9px] px-1 py-px rounded bg-white/10 text-zinc-300">TERKUNCI</span>}
                          </div>
                          <div className="num text-[10px] text-zinc-500">
                            #{c.id} · {c.label}
                            {!c.nutrition && " · tanpa data gizi"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="num text-right px-2 text-zinc-300">{fmt.pct(c.sharePct)}</td>
                    <td className="num text-right px-2 text-zinc-300">{fmt.int(c.weightG)} g</td>
                    <td className="num text-right px-2 text-zinc-100">{c.nutrition ? `${fmt.int(c.kcal)} kkal` : "—"}</td>
                    <td className="px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${c.meanConf * 100}%`, background: THERMAL_CSS, backgroundSize: `${100 / Math.max(c.meanConf, 0.01)}% 100%` }}
                          />
                        </div>
                        <span className="num text-[10.5px] text-zinc-300 w-9 text-right">{(c.meanConf * 100).toFixed(1)}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {a && a.classes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                    Tidak ada segmen makanan di atas ambang area minimum.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
