"use client";

import { FiberLeafIcon, GpuPulseIcon, NeuralStageIcon } from "@/components/icons";
import { fmt } from "@/lib/analysis";
import { useDash } from "./store";
import { CardHeader, ClassChip } from "./ui";

export function MicroTelemetryCard() {
  const { analysis: a, diet, focus, setHovered, toggleIsolate } = useDash();

  const totals = a?.totals ?? { fiber: 0, sugar: 0, sodium: 0, kcal: 0, protein: 0, fat: 0, carbs: 0, weight: 0 };
  const limits = [
    { label: "Serat", value: totals.fiber, max: diet.fiber, unit: "g", goodHigh: true, color: "#06B6D4" },
    { label: "Gula", value: totals.sugar, max: diet.sugarMax, unit: "g", goodHigh: false, color: "#F59E0B" },
    { label: "Natrium", value: totals.sodium, max: diet.sodiumMax, unit: "mg", goodHigh: false, color: "#8B5CF6" },
  ];

  const timing = a?.timing ?? { preprocess: 0, inference: 0, postprocess: 0 };

  return (
    <section className="card-l1 p-5 flex flex-col gap-4">
      <CardHeader
        icon={<FiberLeafIcon size={15} />}
        title="Rincian Mikronutrisi & Telemetri SegFormer"
        subtitle="Pantauan serat, gula, dan natrium terhadap batas aman harian serta profil pipeline inferensi"
      />

      {/* Indikator batas aman harian */}
      <div className="grid grid-cols-3 gap-2.5">
        {limits.map((l) => {
          const pct = Math.min(100, (l.value / (l.max || 1)) * 100);
          const warn = !l.goodHigh && pct > 75;
          return (
            <div key={l.label} className="card-l2 p-3">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-zinc-400">{l.label}</span>
                <span className={`num text-[10px] ${warn ? "text-red-400" : "text-zinc-500"}`}>
                  {fmt.int(pct)}% {l.goodHigh ? "target" : "batas"}
                </span>
              </div>
              <div className="num text-[15px] font-semibold text-zinc-100">
                {l.unit === "mg" ? fmt.int(l.value) : fmt.d1(l.value)}{" "}
                <span className="text-[10.5px] font-normal text-zinc-500">
                  / {l.max} {l.unit}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden mt-2">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, background: warn ? "#EF4444" : l.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabel mikronutrisi per bahan */}
      <div className="card-l2 overflow-hidden">
        <div className="overflow-x-auto max-h-[175px]">
          <table className="w-full text-[11.5px]">
            <thead className="sticky top-0 bg-[#0E0E11] z-10">
              <tr className="text-[10px] uppercase tracking-wider text-zinc-500 border-b border-[#1F1F24]">
                <th className="text-left font-medium px-3.5 py-2">Bahan Terdeteksi</th>
                <th className="text-right font-medium px-2.5 py-2">Serat</th>
                <th className="text-right font-medium px-2.5 py-2">Gula</th>
                <th className="text-right font-medium px-3.5 py-2">Natrium</th>
              </tr>
            </thead>
            <tbody>
              {a?.classes.map((c) => {
                const active = focus === c.id;
                return (
                  <tr
                    key={c.id}
                    onMouseEnter={() => setHovered(c.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => toggleIsolate(c.id)}
                    className="cursor-pointer border-t border-[#1A1A1F] transition-colors"
                    style={{
                      background: active ? `${c.hex}14` : undefined,
                      opacity: focus !== null && !active ? 0.45 : 1,
                    }}
                  >
                    <td className="px-3.5 py-2">
                      <span className="inline-flex items-center gap-2 text-zinc-200">
                        <ClassChip hex={c.hex} category={c.category} size={13} />
                        {c.name}
                      </span>
                    </td>
                    <td className="num text-right px-2.5 text-cyan-300">{fmt.d1(c.fiber)} g</td>
                    <td className="num text-right px-2.5 text-amber-300">{fmt.d1(c.sugar)} g</td>
                    <td className="num text-right px-3.5 text-violet-300">{fmt.int(c.sodium)} mg</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Panel Telemetri Pipeline Inferensi SegFormer */}
      <div className="card-l2 p-4 mt-auto">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-sky-500/10 border border-sky-500/20 grid place-items-center text-sky-400">
              <NeuralStageIcon size={14} />
            </span>
            <h4 className="text-[12px] font-semibold text-zinc-200">Telemetri Pipeline Inferensi</h4>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] text-emerald-400">
            <GpuPulseIcon size={13} />
            <span className="num">{a?.device.toUpperCase() ?? "—"}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            { k: "Backbone", v: "MiT-B0 (4 Stage)" },
            { k: "Decode Head", v: "All-MLP (256-dim)" },
            { k: "Tensor Input", v: a ? a.inputTensor.join("×") : "1×3×256×256" },
            { k: "Pra-pemrosesan", v: `${fmt.d2(timing.preprocess)} ms` },
            { k: "Waktu Inferensi", v: `${fmt.d2(timing.inference)} ms` },
            { k: "Kelas Aktif", v: `${a?.classes.length ?? 0} / 104 kelas` },
          ].map((item) => (
            <div key={item.k} className="rounded-lg bg-[#141417] border border-[#1F1F24] px-2.5 py-2">
              <div className="text-[9.5px] uppercase tracking-wider text-zinc-500">{item.k}</div>
              <div className="num text-[11.5px] text-zinc-100 mt-0.5 truncate">{item.v}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
