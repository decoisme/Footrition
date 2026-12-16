"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { ClockIcon } from "@/components/icons";
import { fmt } from "@/lib/analysis";
import { type HeatCell, MEAL_SLOTS, WEEK_DAYS, weeklyHeat } from "@/lib/history";
import { useDash } from "./store";
import { CardHeader, Segmented } from "./ui";

const SCALE_COLORS = ["#18181B", "#0C4A6E", "#0284C7", "#38BDF8", "#4ADE80"];

function levelFor(val: number, max: number): number {
  if (val <= 0) return 0;
  const r = val / (max || 1);
  if (r < 0.28) return 1;
  if (r < 0.54) return 2;
  if (r < 0.78) return 3;
  return 4;
}

export function WeeklyHeatmapCard() {
  const { analysis: a, diet } = useDash();
  const [metric, setMetric] = useState<"kcal" | "proteinDensity">("kcal");
  const [active, setActive] = useState<HeatCell | null>(null);

  const cells = useMemo(() => weeklyHeat(diet, a), [diet, a]);
  const maxVal = useMemo(() => {
    return cells.reduce((m, c) => Math.max(m, metric === "kcal" ? c.kcal : c.proteinDensity), 1);
  }, [cells, metric]);

  const todayIdx = (new Date().getDay() + 6) % 7;

  return (
    <section className="card-l1 p-5 flex flex-col">
      <CardHeader
        icon={<ClockIcon size={15} />}
        title="Heatmap Intensitas Kalori & Pola Waktu Makan"
        subtitle="Distribusi asupan mingguan per hari dan slot makan (sorot atau klik sel untuk rincian)"
        right={
          <Segmented
            layoutId="heat-metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: "kcal", label: "Total Kalori" },
              { value: "proteinDensity", label: "Kepadatan Protein" },
            ]}
          />
        }
      />

      <div className="card-l2 p-4 flex-1 flex flex-col justify-between">
        <div className="overflow-x-auto">
          <div className="min-w-[460px]">
            {/* Header slot makan */}
            <div className="grid grid-cols-[64px_repeat(6,minmax(0,1fr))] gap-1.5 mb-2">
              <div />
              {MEAL_SLOTS.map((slot) => (
                <div key={slot} className="text-[10px] text-zinc-500 text-center truncate">
                  {slot}
                </div>
              ))}
            </div>

            {/* Baris hari */}
            <div className="flex flex-col gap-1.5">
              {WEEK_DAYS.map((day, di) => (
                <div key={day} className="grid grid-cols-[64px_repeat(6,minmax(0,1fr))] gap-1.5 items-center">
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                    {di === todayIdx && <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />}
                    <span className={di === todayIdx ? "text-zinc-100 font-medium" : ""}>{day}</span>
                  </div>
                  {MEAL_SLOTS.map((_, si) => {
                    const cell = cells[di * MEAL_SLOTS.length + si];
                    const val = metric === "kcal" ? cell.kcal : cell.proteinDensity;
                    const lvl = levelFor(val, maxVal);
                    const isSelected = active?.day === di && active?.slot === si;
                    const isTodayLunch = di === todayIdx && si === 2;
                    return (
                      <motion.button
                        key={si}
                        whileHover={{ scale: 1.08, zIndex: 5 }}
                        whileTap={{ scale: 0.96 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        onMouseEnter={() => setActive(cell)}
                        onClick={() => setActive(cell)}
                        className="relative h-9 rounded-md border transition-shadow flex items-center justify-center"
                        style={{
                          background: SCALE_COLORS[lvl],
                          borderColor: isSelected
                            ? "#FFFFFF"
                            : isTodayLunch
                              ? "rgba(56,189,248,0.65)"
                              : "rgba(255,255,255,0.05)",
                          boxShadow: isSelected ? "0 0 12px rgba(56,189,248,0.45)" : undefined,
                        }}
                        aria-label={`${day} ${MEAL_SLOTS[si]}`}
                      >
                        <span
                          className={`num text-[10px] font-medium ${
                            lvl >= 3 ? "text-zinc-950" : lvl >= 1 ? "text-zinc-100" : "text-zinc-600"
                          }`}
                        >
                          {val > 0 ? (metric === "kcal" ? fmt.int(val) : fmt.d1(val)) : "—"}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detail popover / strip & legenda 5 tingkat */}
        <div className="mt-4 pt-3 border-t border-[#1F1F24] flex flex-wrap items-center justify-between gap-3">
          <AnimatePresence mode="wait">
            {active ? (
              <motion.div
                key={`${active.day}-${active.slot}`}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="text-[11px] text-zinc-300 flex flex-wrap items-center gap-x-3 gap-y-1"
              >
                <span className="font-semibold text-zinc-100">
                  {WEEK_DAYS[active.day]} · {MEAL_SLOTS[active.slot]}
                </span>
                <span className="num text-sky-300">{fmt.int(active.kcal)} kkal</span>
                <span className="num text-emerald-400">
                  {fmt.d1(active.protein)} g protein ({fmt.d1(active.proteinDensity)} g/100kkal)
                </span>
                {active.items.length > 0 && (
                  <span className="text-zinc-500">Menu: {active.items.join(", ")}</span>
                )}
              </motion.div>
            ) : (
              <span className="text-[11px] text-zinc-500">
                Sorot sel pada matriks untuk melihat rincian kalori, protein, dan menu.
              </span>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
            <span>Rendah</span>
            {SCALE_COLORS.map((col, i) => (
              <span
                key={i}
                className="w-3.5 h-3.5 rounded-[3px] border border-white/10"
                style={{ background: col }}
              />
            ))}
            <span>Maks</span>
          </div>
        </div>
      </div>
    </section>
  );
}
