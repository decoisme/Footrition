import nutritionDbJson from "@/data/nutrition_db.json";
import type { Category, ClassMeta, DietPreset, NutritionEntry } from "./types";

export const NUTRITION_DB = nutritionDbJson as Record<string, NutritionEntry>;

export const FOODSEG103_ID2LABEL: Record<number, string> = {
  0: "background", 1: "candy", 2: "egg tart", 3: "french fries", 4: "chocolate",
  5: "biscuit", 6: "popcorn", 7: "pudding", 8: "ice cream", 9: "cheese butter",
  10: "cake", 11: "wine", 12: "milkshake", 13: "coffee", 14: "juice",
  15: "milk", 16: "tea", 17: "almond", 18: "red beans", 19: "cashew",
  20: "dried cranberries", 21: "soy", 22: "walnut", 23: "peanut", 24: "egg",
  25: "apple", 26: "date", 27: "apricot", 28: "avocado", 29: "banana",
  30: "strawberry", 31: "cherry", 32: "blueberry", 33: "raspberry", 34: "mango",
  35: "olives", 36: "peach", 37: "lemon", 38: "pear", 39: "fig",
  40: "pineapple", 41: "grape", 42: "kiwi", 43: "melon", 44: "orange",
  45: "watermelon", 46: "steak", 47: "pork", 48: "chicken duck", 49: "sausage",
  50: "fried meat", 51: "lamb", 52: "sauce", 53: "crab", 54: "fish",
  55: "shellfish", 56: "shrimp", 57: "soup", 58: "bread", 59: "corn",
  60: "hamburg", 61: "pizza", 62: "hanamaki baozi", 63: "wonton dumplings", 64: "pasta",
  65: "noodles", 66: "rice", 67: "pie", 68: "tofu", 69: "eggplant",
  70: "potato", 71: "garlic", 72: "cauliflower", 73: "tomato", 74: "kelp",
  75: "seaweed", 76: "spring onion", 77: "rape", 78: "ginger", 79: "okra",
  80: "lettuce", 81: "pumpkin", 82: "cucumber", 83: "white radish", 84: "carrot",
  85: "asparagus", 86: "bamboo shoots", 87: "broccoli", 88: "celery stick", 89: "cilantro mint",
  90: "snow peas", 91: "cabbage", 92: "bean sprouts", 93: "onion", 94: "pepper",
  95: "green beans", 96: "French beans", 97: "king oyster mushroom", 98: "shiitake", 99: "enoki mushroom",
  100: "oyster mushroom", 101: "white button mushroom", 102: "salad", 103: "other ingredients",
};

/** Nama Indonesia untuk kelas yang tidak tercakup nutrition_db.json */
const ID_NAMES: Record<string, string> = {
  candy: "Permen", "egg tart": "Tar Telur", "french fries": "Kentang Goreng", chocolate: "Cokelat",
  biscuit: "Biskuit", popcorn: "Popcorn", pudding: "Puding", "ice cream": "Es Krim",
  "cheese butter": "Keju / Mentega", cake: "Kue", wine: "Anggur (Minuman)", milkshake: "Milkshake",
  coffee: "Kopi", juice: "Jus", milk: "Susu", tea: "Teh", almond: "Almon", "red beans": "Kacang Merah",
  cashew: "Kacang Mete", "dried cranberries": "Kranberi Kering", soy: "Kedelai", walnut: "Kenari",
  peanut: "Kacang Tanah", date: "Kurma", apricot: "Aprikot", cherry: "Ceri", blueberry: "Bluberi",
  raspberry: "Rasberi", olives: "Zaitun", peach: "Persik", lemon: "Lemon", pear: "Pir", fig: "Ara",
  pineapple: "Nanas", grape: "Anggur", kiwi: "Kiwi", melon: "Melon", lamb: "Daging Domba",
  crab: "Kepiting", shellfish: "Kerang", "hanamaki baozi": "Bakpao", "wonton dumplings": "Pangsit",
  pie: "Pai", garlic: "Bawang Putih", kelp: "Kelp", seaweed: "Rumput Laut", "spring onion": "Daun Bawang",
  rape: "Sawi", ginger: "Jahe", okra: "Okra", pumpkin: "Labu", "white radish": "Lobak Putih",
  asparagus: "Asparagus", "bamboo shoots": "Rebung", "celery stick": "Seledri", "cilantro mint": "Ketumbar / Mint",
  "snow peas": "Kacang Kapri", "bean sprouts": "Tauge", onion: "Bawang Bombay", "green beans": "Buncis",
  "French beans": "Kacang Panjang", "king oyster mushroom": "Jamur Tiram Raja", shiitake: "Jamur Shiitake",
  "enoki mushroom": "Jamur Enoki", "oyster mushroom": "Jamur Tiram", "white button mushroom": "Jamur Kancing",
  salad: "Salad", "other ingredients": "Bahan Lain",
};

const CATEGORY_LISTS: Record<Category, string[]> = {
  carbs: [
    "rice", "noodles", "pasta", "bread", "corn", "potato", "hamburg", "pizza", "french fries", "cake",
    "biscuit", "pie", "hanamaki baozi", "wonton dumplings", "candy", "popcorn", "egg tart", "pumpkin",
  ],
  protein: [
    "egg", "steak", "pork", "chicken duck", "fish", "shrimp", "tofu", "lamb", "crab", "shellfish",
    "soy", "red beans",
  ],
  fat: [
    "sausage", "fried meat", "avocado", "cheese butter", "almond", "cashew", "walnut", "peanut",
    "chocolate", "olives", "ice cream",
  ],
  fiber: [
    "apple", "banana", "strawberry", "mango", "orange", "watermelon", "date", "apricot", "cherry",
    "blueberry", "raspberry", "peach", "lemon", "pear", "fig", "pineapple", "grape", "kiwi", "melon",
    "dried cranberries", "eggplant", "garlic", "cauliflower", "tomato", "kelp", "seaweed", "spring onion",
    "rape", "ginger", "okra", "lettuce", "cucumber", "white radish", "carrot", "asparagus",
    "bamboo shoots", "broccoli", "celery stick", "cilantro mint", "snow peas", "cabbage", "bean sprouts",
    "onion", "pepper", "green beans", "French beans", "king oyster mushroom", "shiitake", "enoki mushroom",
    "oyster mushroom", "white button mushroom", "salad",
  ],
  other: [],
};

export const CATEGORY_META: Record<Category, { name: string; short: string; hex: string; height: number }> = {
  carbs: { name: "Karbohidrat", short: "Karbo", hex: "#3B82F6", height: 2.2 },
  protein: { name: "Protein", short: "Protein", hex: "#10B981", height: 2.0 },
  fat: { name: "Lemak", short: "Lemak", hex: "#F59E0B", height: 1.8 },
  fiber: { name: "Sayuran & Serat", short: "Serat", hex: "#06B6D4", height: 2.4 },
  other: { name: "Saus & Lainnya", short: "Lainnya", hex: "#8B5CF6", height: 0.6 },
};

export function categoryOf(label: string): Category {
  for (const cat of Object.keys(CATEGORY_LISTS) as Category[]) {
    if (CATEGORY_LISTS[cat].includes(label)) return cat;
  }
  return "other";
}

/** Mikronutrien perkiraan per 100 g (USDA FoodData Central, dibulatkan). */
export const MICROS: Record<string, { fiber: number; sugar: number; sodium: number }> = {
  egg: { fiber: 0, sugar: 1.1, sodium: 124 },
  apple: { fiber: 2.4, sugar: 10.4, sodium: 1 },
  avocado: { fiber: 6.7, sugar: 0.7, sodium: 7 },
  banana: { fiber: 2.6, sugar: 12.2, sodium: 1 },
  strawberry: { fiber: 2.0, sugar: 4.9, sodium: 1 },
  mango: { fiber: 1.6, sugar: 13.7, sodium: 1 },
  orange: { fiber: 2.4, sugar: 9.4, sodium: 0 },
  watermelon: { fiber: 0.4, sugar: 6.2, sodium: 1 },
  steak: { fiber: 0, sugar: 0, sodium: 60 },
  pork: { fiber: 0, sugar: 0, sodium: 55 },
  chicken_duck: { fiber: 0, sugar: 0, sodium: 74 },
  sausage: { fiber: 0, sugar: 1.0, sodium: 750 },
  fried_meat: { fiber: 0.1, sugar: 0, sodium: 300 },
  sauce: { fiber: 1.5, sugar: 5.0, sodium: 600 },
  fish: { fiber: 0, sugar: 0, sodium: 61 },
  shrimp: { fiber: 0, sugar: 0, sodium: 111 },
  soup: { fiber: 0.5, sugar: 1.2, sodium: 340 },
  bread: { fiber: 6.0, sugar: 4.4, sodium: 450 },
  corn: { fiber: 2.4, sugar: 4.5, sodium: 1 },
  hamburg: { fiber: 1.3, sugar: 5.0, sodium: 500 },
  pizza: { fiber: 2.3, sugar: 3.6, sodium: 600 },
  pasta: { fiber: 1.8, sugar: 0.6, sodium: 1 },
  noodles: { fiber: 1.2, sugar: 0.4, sodium: 5 },
  rice: { fiber: 0.4, sugar: 0.1, sodium: 1 },
  tofu: { fiber: 2.3, sugar: 0.6, sodium: 14 },
  eggplant: { fiber: 2.5, sugar: 3.2, sodium: 1 },
  potato: { fiber: 1.8, sugar: 0.9, sodium: 5 },
  cauliflower: { fiber: 2.3, sugar: 2.1, sodium: 15 },
  tomato: { fiber: 1.2, sugar: 2.6, sodium: 5 },
  lettuce: { fiber: 1.3, sugar: 1.2, sodium: 28 },
  cucumber: { fiber: 0.5, sugar: 1.7, sodium: 2 },
  carrot: { fiber: 3.0, sugar: 3.5, sodium: 58 },
  broccoli: { fiber: 3.3, sugar: 1.4, sodium: 41 },
  cabbage: { fiber: 1.9, sugar: 2.8, sodium: 8 },
  pepper: { fiber: 2.1, sugar: 4.2, sodium: 4 },
  mushroom: { fiber: 2.2, sugar: 2.3, sodium: 2 },
};

export function lookupNutrition(label: string): { key: string | null; nutrition: NutritionEntry | null } {
  const candidates = [
    label,
    label.replace(/ /g, "_"),
    label.includes("mushroom") || label === "shiitake" ? "mushroom" : "",
    label === "salad" ? "lettuce" : "",
  ];
  for (const k of candidates) {
    if (k && NUTRITION_DB[k]) return { key: k, nutrition: NUTRITION_DB[k] };
  }
  return { key: null, nutrition: null };
}

export function metaFor(id: number): ClassMeta {
  const label = FOODSEG103_ID2LABEL[id] ?? `class_${id}`;
  return { id, label, ...lookupNutrition(label) };
}

export function displayName(meta: ClassMeta): string {
  if (meta.nutrition) {
    // Ambil bagian Indonesia saja: "Nasi Putih (Cooked White Rice)" -> "Nasi Putih"
    return meta.nutrition.display_name.replace(/\s*\(.*\)\s*$/, "");
  }
  return ID_NAMES[meta.label] ?? meta.label;
}

export const DIET_PRESETS: DietPreset[] = [
  { id: "seimbang", name: "Seimbang (2.000 kkal)", kcal: 2000, protein: 75, carbs: 260, fat: 65, fiber: 28, sugarMax: 50, sodiumMax: 2000 },
  { id: "tinggi-protein", name: "Tinggi Protein (2.200 kkal)", kcal: 2200, protein: 150, carbs: 220, fat: 70, fiber: 30, sugarMax: 45, sodiumMax: 2000 },
  { id: "rendah-karbo", name: "Rendah Karbo (1.800 kkal)", kcal: 1800, protein: 110, carbs: 90, fat: 110, fiber: 25, sugarMax: 30, sodiumMax: 1800 },
  { id: "defisit", name: "Defisit Kalori (1.600 kkal)", kcal: 1600, protein: 100, carbs: 170, fat: 50, fiber: 30, sugarMax: 35, sodiumMax: 1500 },
];

export const MEALS_PER_DAY = 3;

/** Estimasi skala: lebar frame foto diasumsikan 25 cm (sama dengan default app Streamlit). */
export const PHOTO_WIDTH_CM = 25;

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}

/** Variasi warna per kelas dalam satu kategori (index 0 = warna dasar). */
export function shadeFor(baseHex: string, index: number): string {
  const steps = [0, 0.32, -0.28, 0.55, -0.45, 0.18];
  const amt = steps[index % steps.length];
  const [r, g, b] = hexToRgb(baseHex);
  const mix = (c: number) => (amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  return rgbToHex([mix(r), mix(g), mix(b)]);
}
