import { metaFor } from "./foodData";
import type { RawSegmentation } from "./analysis";
import type { ClassMeta, HealthInfo, NutritionEntry, StageMap } from "./types";

const DEFAULT_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001";
const STORAGE_KEY = "footrition_api_url";

export function getApiUrl(): string {
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("api");
    if (param) {
      const clean = param.replace(/\/+$/, "");
      localStorage.setItem(STORAGE_KEY, clean);
      return clean;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return saved.replace(/\/+$/, "");
  }
  return DEFAULT_API_URL.replace(/\/+$/, "");
}

export function setApiUrl(url: string) {
  if (typeof window === "undefined") return;
  const clean = url.trim().replace(/\/+$/, "");
  if (clean) localStorage.setItem(STORAGE_KEY, clean);
  else localStorage.removeItem(STORAGE_KEY);
}

const TUNNEL_HEADERS = {
  "Bypass-Tunnel-Reminder": "true",
  "ngrok-skip-browser-warning": "true",
};

export async function fetchHealth(): Promise<HealthInfo> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`${getApiUrl()}/api/health`, {
      signal: ctrl.signal,
      headers: TUNNEL_HEADERS,
    });
    clearTimeout(t);
    if (!res.ok) return { online: false };
    const data = await res.json();
    return { online: true, ...data };
  } catch {
    return { online: false };
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Decode PNG grayscale menjadi array kanal R */
async function decodeGray(src: string): Promise<{ w: number; h: number; data: Uint8ClampedArray }> {
  const img = await loadImage(src);
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const out = new Uint8ClampedArray(c.width * c.height);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
  return { w: c.width, h: c.height, data: out };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

interface ApiClass {
  id: number;
  label: string;
  key: string | null;
  nutrition: NutritionEntry | null;
}

export async function segmentImage(file: File, minAreaPct = 0.8): Promise<RawSegmentation> {
  const form = new FormData();
  form.append("file", file);
  form.append("min_area_pct", String(minAreaPct));
  const res = await fetch(`${getApiUrl()}/api/segment`, {
    method: "POST",
    body: form,
    headers: TUNNEL_HEADERS,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Server error (${res.status})`);
  }
  const data = await res.json();

  const [maskImg, confImg, photoUrl] = await Promise.all([
    decodeGray(data.mask_png),
    decodeGray(data.conf_png),
    readAsDataUrl(file),
  ]);
  const stages: StageMap[] = await Promise.all(
    (data.stages as { shape: number[]; png: string }[]).map(async (s) => {
      const g = await decodeGray(s.png);
      return { w: g.w, h: g.h, shape: s.shape, data: g.data };
    }),
  );

  const classes: ClassMeta[] = (data.classes as ApiClass[]).map((c) => ({
    ...metaFor(c.id),
    key: c.key,
    nutrition: c.nutrition,
  }));

  return {
    id: `scan-${Date.now()}`,
    fileName: file.name,
    source: "live",
    width: maskImg.w,
    height: maskImg.h,
    origWidth: data.orig_width,
    origHeight: data.orig_height,
    photoUrl,
    mask: new Uint8Array(maskImg.data.buffer),
    conf: new Uint8Array(confImg.data.buffer),
    classes,
    stages,
    timing: {
      preprocess: data.timing.preprocess_ms,
      inference: data.timing.inference_ms,
      postprocess: data.timing.postprocess_ms,
    },
    device: data.device,
    deviceName: data.device_name,
    inputTensor: data.input_tensor,
  };
}
