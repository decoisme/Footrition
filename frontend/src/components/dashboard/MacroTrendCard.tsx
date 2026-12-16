"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CarbsGrainIcon, LipidDropIcon, ProteinHexIcon, SparkIcon } from "@/components/icons";
import { fmt } from "@/lib/analysis";
import { dailyTrend, scanHistory } from "@/lib/history";
import { useDash } from "./store";
import { CardHeader } from "./ui";

type MacroKey = "carbs" | "protein" | "fat";

const MACROS: {
  key: MacroKey;
  label: string;
  color: string;
  Icon: (p: { size?: number; className?: string }) => React.JSX.Element;
}[] = [
  { key: "carbs", label: "Karbohidrat", color: "#3B82F6", Icon: CarbsGrainIcon },
  { key: "protein", label: "Protein", color: "#10B981", Icon: ProteinHexIcon },
  { key: "fat", label: "Lemak", color: "#F59E0B", Icon: LipidDropIcon },
];

interface MultiTipProps {
  active?: boolean;
  label?: string;
  payload?: { dataKey?: string; name?: string; value?: number; color?: string }[];
}

function MultiTip({ active, label, payload }: MultiTipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg px-3 py-2 text-[11px] min-w-[155px]">
      <div className="text-zinc-400 font-medium mb-1.5 border-b border-white/10 pb-1">{label}</div>
      <div className="flex flex-col gap-1">
        {payload.map((p) => (
          <div key={p.dataKey} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="num text-zinc-100 font-medium">{fmt.d1(p.value ?? 0)} g</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MacroTrendCard() {
  const { analysis: a, diet, rangeDays } = useDash();
  const [hidden, setHidden] = useState<Record<MacroKey, boolean>>({
    carbs: false,
    protein: false,
    fat: false,
  });

  const trend = useMemo(() => dailyTrend(rangeDays, diet, a), [rangeDays, diet, a]);
  const spark = useMemo(() => scanHistory(a, diet), [a, diet]);

  const totals = a?.totals ?? { carbs: 0, protein: 0, fat: 0, kcal: 0, fiber: 0, sugar: 0, sodium: 0, weight: 0 };
  const targets: Record<MacroKey, number> = {
    carbs: diet.carbs,
    protein: diet.protein,
    fat: diet.fat,
  };

  // Hitung insight otomatis berdasarkan rasio kalori makro (4-4-9)
  const insight = useMemo(() => {
    const cKcal = totals.carbs * 4;
    const pKcal = totals.protein * 4;
    const fKcal = totals.fat * 9;
    const sum = cKcal + pKcal + fKcal;
    if (sum < 10) {
      return {
        tone: "zinc",
        badge: "Menunggu Data",
        text: "Unggah foto makanan atau pilih sampel piring untuk mengevaluasi keseimbangan makronutrisi.",
      };
    }
    const pRatio = (pKcal / sum) * 100;
    const cRatio = (cKcal / sum) * 100;
    const fRatio = (fKcal / sum) * 100;

    if (pRatio >= 22 && fRatio <= 35 && totals.fiber >= 4) {
      return {
        tone: "emerald",
        badge: "Seimbang Optimal",
        text: `Komposisi makro proporsional (Karbo ${fmt.int(cRatio)}% · Protein ${fmt.int(pRatio)}% · Lemak ${fmt.int(fRatio)}%) dengan dukungan serat ${fmt.d1(totals.fiber)} g yang baik untuk kestabilan glikemik.`,
      };
    }
    if (fRatio > 38) {
      return {
        tone: "amber",
        badge: "Dominan Lemak",
        text: `Kontribusi energi dari lemak mencapai ${fmt.int(fRatio)}% (ideal 20–35%). Pertimbangkan menambah porsi sayuran hijau atau mengurangi saus berlemak pada makan berikutnya.`,
      };
    }
    if (pRatio < 15) {
      return {
        tone: "sky",
        badge: "Perlu Tambah Protein",
        text: `Rasio protein baru ${fmt.int(pRatio)}% dari total energi (${fmt.d1(totals.protein)} g). Tambahkan sumber protein rendah lemak seperti dada ayam, ikan, tahu, atau telur rebus.`,
      };
    }
    return {
      tone: "sky",
      badge: "Cukup Seimbang",
      text: `Distribusi energi berada di Karbo ${fmt.int(cRatio)}% · Protein ${fmt.int(pRatio)}% · Lemak ${fmt.int(fRatio)}%. Penuhi sisa target harian dengan tambahan serat dan mikronutrien.`,
    };
  }, [totals]);

  const toggleLine = (k: MacroKey) => setHidden((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <section className="card-l1 p-5 flex flex-col">
      <CardHeader
        icon={<CarbsGrainIcon size={15} />}
        title="Rincian Makronutrisi & Tren Asupan"
        subtitle={`Perbandingan porsi saat ini terhadap target harian (${diet.name}) serta tren ${rangeDays} hari terakhir`}
      />

      {/* 3 Sub-Blok Makronutrisi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {MACROS.map(({ key, label, color, Icon }) => {
          const val = totals[key];
          const pct = targets[key] ? Math.min(150, (val / targets[key]) * 100) : 0;
          const gradId = `macro-grad-${key}`;
          return (
            <div key={key} className="card-l2 p-3.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-300">
                  <span style={{ color }}>
                    <Icon size={15} />
                  </span>
                  {label}
                </span>
                <span className="num text-[10.5px] px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-400">
                  {fmt.int(pct)}% AKG
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between">
                <div className="flex items-baseline gap-1">
                  <span className="num text-[22px] font-semibold text-zinc-50">{fmt.d1(val)}</span>
                  <span className="num text-[11px] text-zinc-500">g</span>
                </div>
                <span className="num text-[10px] text-zinc-500">/ {targets[key]} g</span>
              </div>

              {/* Mini area sparkline */}
              <div className="h-[40px] mt-2 -mx-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={spark} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
                    <defs>
                      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={0.38} />
                        <stop offset="100%" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey={key}
                      stroke={color}
                      strokeWidth={1.75}
                      fill={`url(#${gradId})`}
                      dot={false}
                      isAnimationActive={true}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Multi-Line Chart */}
      <div className="card-l2 p-4 flex-1 flex flex-col min-h-[260px]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h4 className="text-[12px] font-semibold text-zinc-200">Kurva Tren Makronutrisi ({rangeDays} Hari)</h4>
            <p className="text-[10.5px] text-zinc-500">Klik legenda untuk menyembunyikan atau menampilkan kurva</p>
          </div>
          <div className="flex items-center gap-1.5">
            {MACROS.map(({ key, label, color }) => {
              const off = hidden[key];
              return (
                <button
                  key={key}
                  onClick={() => toggleLine(key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] transition-all ${
                    off
                      ? "border-[#1F1F24] bg-transparent text-zinc-600 line-through"
                      : "border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: off ? "#3F3F46" : color, boxShadow: off ? "none" : `0 0 6px ${color}` }}
                  />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 min-h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 2, left: -12 }}>
              <CartesianGrid stroke="#1F1F24" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#71717A", fontSize: 10.5, fontFamily: "var(--font-jetbrains)" }}
                axisLine={{ stroke: "#242429" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#71717A", fontSize: 10.5, fontFamily: "var(--font-jetbrains)" }}
                axisLine={false}
                tickLine={false}
                unit="g"
              />
              <Tooltip
                cursor={{ stroke: "rgba(255,255,255,0.22)", strokeWidth: 1, strokeDasharray: "3 3" }}
                content={<MultiTip />}
              />
              {!hidden.carbs && (
                <Line
                  type="monotone"
                  dataKey="carbs"
                  name="Karbohidrat"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4.5, fill: "#3B82F6", stroke: "#09090B", strokeWidth: 2 }}
                />
              )}
              {!hidden.protein && (
                <Line
                  type="monotone"
                  dataKey="protein"
                  name="Protein"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4.5, fill: "#10B981", stroke: "#09090B", strokeWidth: 2 }}
                />
              )}
              {!hidden.fat && (
                <Line
                  type="monotone"
                  dataKey="fat"
                  name="Lemak"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4.5, fill: "#F59E0B", stroke: "#09090B", strokeWidth: 2 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Smart Nutrition Insight Strip */}
      <div className="mt-4 card-l2 px-4 py-3 flex items-start gap-3 border-l-2 border-l-emerald-500/70">
        <div className="mt-0.5 w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 grid place-items-center text-emerald-400 shrink-0">
          <SparkIcon size={14} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[11.5px] font-semibold text-zinc-100">Analisis Keseimbangan Gizi AI</span>
            <span
              className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                insight.tone === "emerald"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : insight.tone === "amber"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-sky-500/15 text-sky-300"
              }`}
            >
              {insight.badge}
            </span>
          </div>
          <p className="text-[11.5px] text-zinc-400 leading-relaxed">{insight.text}</p>
        </div>
      </div>
    </section>
  );
}
