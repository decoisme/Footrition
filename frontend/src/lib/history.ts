/**
 * Data riwayat asupan (simulasi deterministik) untuk grafik tren, sparkline, dan heatmap mingguan.
 * Titik terakhir setiap seri selalu disinkronkan dengan hasil pemindaian aktif.
 */
import type { Analysis, DietPreset } from "./types";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export interface DayPoint {
  label: string;
  carbs: number;
  protein: number;
  fat: number;
  kcal: number;
}

export function dailyTrend(days: number, diet: DietPreset, analysis: Analysis | null): DayPoint[] {
  const rnd = mulberry32(days * 97 + diet.kcal);
  const out: DayPoint[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const wobble = (k: number) => 0.72 + rnd() * 0.5 + Math.sin((days - i) / k) * 0.08;
    const carbs = diet.carbs * wobble(2.3);
    const protein = diet.protein * wobble(3.1);
    const fat = diet.fat * wobble(2.7);
    out.push({
      label: days <= 7 ? DAY_NAMES[d.getDay()] : `${d.getDate()}/${d.getMonth() + 1}`,
      carbs,
      protein,
      fat,
      kcal: carbs * 4 + protein * 4 + fat * 9,
    });
  }
  // Hari ini: 2 makan sebelumnya (simulasi) + makanan yang sedang dipindai
  if (analysis) {
    const last = out[out.length - 1];
    const prev = 0.62;
    last.carbs = diet.carbs * prev + analysis.totals.carbs;
    last.protein = diet.protein * prev + analysis.totals.protein;
    last.fat = diet.fat * prev + analysis.totals.fat;
    last.kcal = last.carbs * 4 + last.protein * 4 + last.fat * 9;
    last.label = "Hari ini";
  }
  return out;
}

export interface ScanPoint {
  idx: number;
  label: string;
  kcal: number;
  protein: number;
  conf: number;
  carbs: number;
  fat: number;
}

/** Riwayat 12 pemindaian terakhir untuk sparkline KPI */
export function scanHistory(analysis: Analysis | null, diet: DietPreset): ScanPoint[] {
  const rnd = mulberry32(4242 + diet.kcal);
  const perMeal = diet.kcal / 3;
  const pts: ScanPoint[] = [];
  for (let i = 0; i < 11; i++) {
    const k = perMeal * (0.6 + rnd() * 0.7);
    pts.push({
      idx: i,
      label: `#${i + 1}`,
      kcal: k,
      protein: (diet.protein / 3) * (0.55 + rnd() * 0.8),
      carbs: (diet.carbs / 3) * (0.55 + rnd() * 0.8),
      fat: (diet.fat / 3) * (0.55 + rnd() * 0.8),
      conf: 0.8 + rnd() * 0.12,
    });
  }
  pts.push({
    idx: 11,
    label: "Kini",
    kcal: analysis?.totals.kcal ?? perMeal,
    protein: analysis?.totals.protein ?? diet.protein / 3,
    carbs: analysis?.totals.carbs ?? diet.carbs / 3,
    fat: analysis?.totals.fat ?? diet.fat / 3,
    conf: analysis?.meanConf ?? 0.85,
  });
  return pts;
}

export const MEAL_SLOTS = ["Sarapan", "Snack Pagi", "Makan Siang", "Snack Sore", "Makan Malam", "Larut Malam"];
export const WEEK_DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export interface HeatCell {
  day: number;
  slot: number;
  kcal: number;
  protein: number;
  proteinDensity: number; // g protein per 100 kkal
  items: string[];
}

const SLOT_WEIGHTS = [0.85, 0.3, 1, 0.35, 0.95, 0.18];
const SLOT_FOODS = [
  ["Roti Gandum", "Telur", "Alpukat", "Pisang"],
  ["Apel", "Kacang Almon", "Yogurt"],
  ["Nasi Putih", "Ayam", "Brokoli", "Tahu", "Sup"],
  ["Stroberi", "Biskuit", "Mangga"],
  ["Ikan Salmon", "Kentang", "Selada", "Steak", "Pasta"],
  ["Susu", "Pisang", "Kacang"],
];

export function weeklyHeat(diet: DietPreset, analysis: Analysis | null): HeatCell[] {
  const rnd = mulberry32(777 + diet.kcal);
  const cells: HeatCell[] = [];
  for (let d = 0; d < 7; d++) {
    for (let s = 0; s < MEAL_SLOTS.length; s++) {
      const skip = rnd() < (s % 2 === 1 ? 0.45 : s === 5 ? 0.7 : 0.08);
      const kcal = skip ? 0 : (diet.kcal / 3.4) * SLOT_WEIGHTS[s] * (0.55 + rnd() * 0.9);
      const protein = skip ? 0 : kcal * (0.03 + rnd() * 0.07);
      const foods = SLOT_FOODS[s];
      const items = skip ? [] : foods.filter(() => rnd() > 0.45).slice(0, 3);
      cells.push({
        day: d,
        slot: s,
        kcal,
        protein,
        proteinDensity: kcal ? (protein / kcal) * 100 : 0,
        items: items.length ? items : skip ? [] : [foods[0]],
      });
    }
  }
  // Sinkronkan sel "hari ini - makan siang" dengan pemindaian aktif
  if (analysis) {
    const today = (new Date().getDay() + 6) % 7;
    const cell = cells.find((c) => c.day === today && c.slot === 2)!;
    cell.kcal = analysis.totals.kcal;
    cell.protein = analysis.totals.protein;
    cell.proteinDensity = analysis.totals.kcal ? (analysis.totals.protein / analysis.totals.kcal) * 100 : 0;
    cell.items = analysis.classes.slice(0, 4).map((c) => c.name);
  }
  return cells;
}
