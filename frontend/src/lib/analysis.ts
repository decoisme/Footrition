import {
  CATEGORY_META,
  MICROS,
  PHOTO_WIDTH_CM,
  categoryOf,
  displayName,
  hexToRgb,
  shadeFor,
} from "./foodData";
import type { Analysis, ClassMeta, ClassStat, StageMap, Totals } from "./types";

export interface RawSegmentation {
  id: string;
  fileName: string;
  source: "demo" | "live";
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  photoUrl: string;
  mask: Uint8Array;
  conf: Uint8Array;
  classes: ClassMeta[];
  stages: StageMap[];
  timing: { preprocess: number; inference: number; postprocess: number };
  device: string;
  deviceName: string;
  inputTensor: number[];
}

/** Hitung piksel tepi: nilai = id kelas jika salah satu tetangga-4 berbeda kelas. */
export function computeEdges(mask: Uint8Array, w: number, h: number): Uint8Array {
  const edges = new Uint8Array(mask.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = mask[i];
      if (c === 0) continue;
      if (
        x === 0 || y === 0 || x === w - 1 || y === h - 1 ||
        mask[i - 1] !== c || mask[i + 1] !== c || mask[i - w] !== c || mask[i + w] !== c
      ) {
        edges[i] = c;
      }
    }
  }
  return edges;
}

export function buildAnalysis(raw: RawSegmentation): Analysis {
  const { mask, conf, width: w, height: h } = raw;
  const n = w * h;

  // Akumulasi statistik per kelas
  const acc = new Map<number, { pixels: number; confSum: number; x0: number; y0: number; x1: number; y1: number }>();
  let foodConfSum = 0;
  let foodPixels = 0;
  for (let i = 0; i < n; i++) {
    const c = mask[i];
    if (c === 0) continue;
    const x = i % w;
    const y = (i / w) | 0;
    let a = acc.get(c);
    if (!a) {
      a = { pixels: 0, confSum: 0, x0: x, y0: y, x1: x, y1: y };
      acc.set(c, a);
    }
    a.pixels++;
    a.confSum += conf[i];
    if (x < a.x0) a.x0 = x;
    if (x > a.x1) a.x1 = x;
    if (y < a.y0) a.y0 = y;
    if (y > a.y1) a.y1 = y;
    foodConfSum += conf[i];
    foodPixels++;
  }

  const cmPerPx = PHOTO_WIDTH_CM / w;
  const areaPerPx = cmPerPx * cmPerPx;
  const categoryCounter: Record<string, number> = {};

  const sortedMetas = [...raw.classes]
    .filter((m) => acc.has(m.id))
    .sort((a, b) => (acc.get(b.id)!.pixels - acc.get(a.id)!.pixels));

  const classes: ClassStat[] = sortedMetas.map((meta) => {
    const a = acc.get(meta.id)!;
    const category = categoryOf(meta.label);
    const idx = categoryCounter[category] ?? 0;
    categoryCounter[category] = idx + 1;
    const hex = shadeFor(CATEGORY_META[category].hex, idx);

    const areaCm2 = a.pixels * areaPerPx;
    const volumeCm3 = areaCm2 * CATEGORY_META[category].height;
    const density = meta.nutrition?.density_g_per_cm3 ?? 0.9;
    const weightG = volumeCm3 * density;
    const f = weightG / 100;
    const nut = meta.nutrition;
    const micro = (meta.key && MICROS[meta.key]) || { fiber: 0, sugar: 0, sodium: 0 };
    const kcal = nut ? nut.calories_per_100g * f : 0;

    return {
      ...meta,
      name: displayName(meta),
      category,
      hex,
      rgb: hexToRgb(hex),
      pixels: a.pixels,
      coveragePct: (a.pixels / n) * 100,
      sharePct: foodPixels ? (a.pixels / foodPixels) * 100 : 0,
      meanConf: a.confSum / a.pixels / 255,
      areaCm2,
      volumeCm3,
      weightG,
      kcal,
      protein: nut ? nut.protein_per_100g * f : 0,
      fat: nut ? nut.fat_per_100g * f : 0,
      carbs: nut ? nut.carbs_per_100g * f : 0,
      fiber: micro.fiber * f,
      sugar: micro.sugar * f,
      sodium: micro.sodium * f,
      kcalPerPixel: kcal / a.pixels,
      bbox: [a.x0, a.y0, a.x1, a.y1],
    };
  });

  const totals: Totals = classes.reduce(
    (t, c) => ({
      kcal: t.kcal + c.kcal,
      protein: t.protein + c.protein,
      fat: t.fat + c.fat,
      carbs: t.carbs + c.carbs,
      fiber: t.fiber + c.fiber,
      sugar: t.sugar + c.sugar,
      sodium: t.sodium + c.sodium,
      weight: t.weight + c.weightG,
    }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugar: 0, sodium: 0, weight: 0 },
  );

  return {
    ...raw,
    createdAt: Date.now(),
    edges: computeEdges(mask, w, h),
    classes,
    totals,
    meanConf: foodPixels ? foodConfSum / foodPixels / 255 : 0,
    foodPixels,
  };
}

/* ------------------------------------------------------------------ */
/* Warna termal ilmiah: #1E3A8A → #06B6D4 → #FACC15 → #EF4444           */
/* ------------------------------------------------------------------ */
const THERMAL_STOPS: [number, [number, number, number]][] = [
  [0, [10, 14, 40]],
  [0.18, [30, 58, 138]],
  [0.45, [6, 182, 212]],
  [0.72, [250, 204, 21]],
  [1, [239, 68, 68]],
];

export const THERMAL_LUT: Uint8ClampedArray = (() => {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < THERMAL_STOPS.length - 2 && t > THERMAL_STOPS[k + 1][0]) k++;
    const [t0, c0] = THERMAL_STOPS[k];
    const [t1, c1] = THERMAL_STOPS[k + 1];
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    lut[i * 3] = c0[0] + (c1[0] - c0[0]) * u;
    lut[i * 3 + 1] = c0[1] + (c1[1] - c0[1]) * u;
    lut[i * 3 + 2] = c0[2] + (c1[2] - c0[2]) * u;
  }
  return lut;
})();

export const THERMAL_CSS = "linear-gradient(90deg, #1E3A8A 0%, #06B6D4 38%, #FACC15 70%, #EF4444 100%)";

/** Inferno-like untuk feature map X-Ray */
const INFERNO_STOPS: [number, [number, number, number]][] = [
  [0, [0, 0, 4]],
  [0.25, [66, 10, 104]],
  [0.5, [147, 38, 103]],
  [0.75, [229, 92, 48]],
  [1, [252, 255, 164]],
];

export const INFERNO_LUT: Uint8ClampedArray = (() => {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < INFERNO_STOPS.length - 2 && t > INFERNO_STOPS[k + 1][0]) k++;
    const [t0, c0] = INFERNO_STOPS[k];
    const [t1, c1] = INFERNO_STOPS[k + 1];
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    for (let j = 0; j < 3; j++) lut[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * u;
  }
  return lut;
})();

export const fmt = {
  int: (v: number) => Math.round(v).toLocaleString("id-ID"),
  d1: (v: number) => v.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  d2: (v: number) => v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  pct: (v: number, d = 1) => v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%",
};
