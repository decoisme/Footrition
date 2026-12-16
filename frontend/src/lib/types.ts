export type Category = "carbs" | "protein" | "fat" | "fiber" | "other";

export type ViewMode = "overlay" | "heatmap" | "xray" | "mask" | "original";

export interface NutritionEntry {
  display_name: string;
  usda_fdc_id: number;
  density_g_per_cm3: number;
  calories_per_100g: number;
  protein_per_100g: number;
  fat_per_100g: number;
  carbs_per_100g: number;
}

export interface ClassMeta {
  id: number;
  label: string;
  key: string | null;
  nutrition: NutritionEntry | null;
}

export interface ClassStat extends ClassMeta {
  name: string;
  category: Category;
  hex: string;
  rgb: [number, number, number];
  pixels: number;
  coveragePct: number; // terhadap seluruh gambar
  sharePct: number; // terhadap total piksel makanan
  meanConf: number;
  areaCm2: number;
  volumeCm3: number;
  weightG: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  sugar: number;
  sodium: number;
  kcalPerPixel: number;
  bbox: [number, number, number, number];
}

export interface StageMap {
  w: number;
  h: number;
  shape: number[];
  data: Uint8ClampedArray; // grayscale 0..255
}

export interface Totals {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  sugar: number;
  sodium: number;
  weight: number;
}

export interface Analysis {
  id: string;
  fileName: string;
  source: "demo" | "live";
  createdAt: number;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  photoUrl: string;
  mask: Uint8Array;
  conf: Uint8Array; // 0..255
  edges: Uint8Array; // classId pada piksel tepi, 0 selain itu
  classes: ClassStat[];
  stages: StageMap[];
  timing: { preprocess: number; inference: number; postprocess: number };
  device: string;
  deviceName: string;
  inputTensor: number[];
  totals: Totals;
  meanConf: number;
  foodPixels: number;
}

export interface DietPreset {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugarMax: number;
  sodiumMax: number;
}

export interface HealthInfo {
  online: boolean;
  device?: string;
  device_name?: string;
  torch_version?: string;
  cuda_version?: string | null;
  python_version?: string;
  vram_gb?: number;
  model_file?: string;
  model_found?: boolean;
  model_loaded?: boolean;
  num_labels?: number;
  input_size?: number;
}
