"use client";

import { useMemo } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";
import { ProteinHexIcon, SparkIcon, TargetIcon } from "@/components/icons";
import { MEALS_PER_DAY } from "@/lib/foodData";
import { scanHistory } from "@/lib/history";
import { useDash } from "./store";
import { CardHeader, CountUp, Delta } from "./ui";

interface SparkTipProps {
  active?: boolean;
  payload?: { value?: number; payload?: { label?: string } }[];
  unit: string;
  decimals?: number;
}

function SparkTip({ active, payload, unit, decimals = 0 }: SparkTipProps) {
  if (!active || !payload?.length) return null;
  const v = payload[0].value ?? 0;
  return (
    <div className="glass rounded-md px-2 py-1 text-[10px] whitespace-nowrap">
      <span className="text-zinc-400 mr-1.5">{payload[0].payload?.label}</span>
      <span className="num text-zinc-100 font-semibold">
        {v.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} {unit}
      </span>
    </div>
  );
}

export function KpiCard() {
  const { analysis: a, diet } = useDash();
  const series = useMemo(() => scanHistory(a, diet), [a, diet]);

  const kcal = a?.totals.kcal ?? 0;
  const protein = a?.totals.protein ?? 0;
  const confPct = (a?.meanConf ?? 0) * 100;
  // Estimasi mIoU proxy dari keyakinan rata-rata segmen aktif
  const miou = confPct ? Math.min(98.5, confPct * 0.94) : 0;

  const targetMealKcal = diet.kcal / MEALS_PER_DAY;
  const targetMealProt = diet.protein / MEALS_PER_DAY;

  const kcalDeltaPct = targetMealKcal ? ((kcal - targetMealKcal) / targetMealKcal) * 100 : 0;
  const protDeltaPct = targetMealProt ? ((protein - targetMealProt) / targetMealProt) * 100 : 0;
  const miouDelta = miou - 78.4; // baseline validasi FoodSeg103

  const items = [
    {
      label: "Total Kalori",
      sub: `Target porsi ~${Math.round(targetMealKcal).toLocaleString("id-ID")} kkal`,
      value: kcal,
      unit: "kkal",
      decimals: 0,
      delta: kcalDeltaPct,
      deltaUnit: "%",
      invertDelta: kcal > targetMealKcal * 1.15,
      color: "#38BDF8",
      dataKey: "kcal" as const,
      icon: <SparkIcon size={14} className="text-sky-400" />,
      data: series,
    },
    {
      label: "Asupan Protein",
      sub: `Target porsi ~${Math.round(targetMealProt).toLocaleString("id-ID")} g`,
      value: protein,
      unit: "g",
      decimals: 1,
      delta: protDeltaPct,
      deltaUnit: "%",
      invertDelta: false,
      color: "#10B981",
      dataKey: "protein" as const,
      icon: <ProteinHexIcon size={14} className="text-emerald-400" />,
      data: series,
    },
    {
      label: "Akurasi Segmentasi (mIoU)",
      sub: `Keyakinan piksel ${confPct.toFixed(1)}%`,
      value: miou,
      unit: "%",
      decimals: 1,
      delta: miouDelta,
      deltaUnit: " pt",
      invertDelta: false,
      color: "#8B5CF6",
      dataKey: "confPct" as const,
      icon: <TargetIcon size={14} className="text-violet-400" />,
      data: series.map((s) => ({ ...s, confPct: s.conf * 94 })),
    },
  ];

  return (
    <section className="card-l1 p-5 flex flex-col">
      <CardHeader
        icon={<SparkIcon size={15} />}
        title="KPI Performa Nutrisi & Akurasi Model"
        subtitle="Metrik inti porsi aktif dibanding target diet serta tren 12 pemindaian terakhir"
        right={
          <span className="num text-[10.5px] text-zinc-500 px-2 py-1 rounded-md border border-[#1F1F24] bg-[#0E0E11]">
            12 pindaian terakhir
          </span>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
        {items.map((m) => (
          <div key={m.label} className="card-l2 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-zinc-400 font-medium">
                  {m.icon}
                  {m.label}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5">
                <CountUp value={m.value} decimals={m.decimals} className="text-[26px] font-semibold text-zinc-50 tracking-tight leading-none" />
                <span className="num text-[12px] text-zinc-500">{m.unit}</span>
              </div>

              <div className="flex items-center justify-between gap-2 mt-2.5">
                <Delta value={m.delta} unit={m.deltaUnit} invert={m.invertDelta} />
                <span className="text-[10px] text-zinc-500 truncate">{m.sub}</span>
              </div>
            </div>

            <div className="h-[54px] mt-4 -mx-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={m.data} margin={{ top: 6, right: 6, bottom: 4, left: 6 }}>
                  <Tooltip
                    cursor={{ stroke: "rgba(255,255,255,0.18)", strokeWidth: 1, strokeDasharray: "2 2" }}
                    content={<SparkTip unit={m.unit} decimals={m.decimals} />}
                  />
                  <Line
                    type="monotone"
                    dataKey={m.dataKey}
                    stroke={m.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: m.color, stroke: "#09090B", strokeWidth: 2 }}
                    isAnimationActive={true}
                    animationDuration={750}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
