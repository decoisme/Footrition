/**
 * Generator sampel demo prosedural.
 * Dipakai ketika backend FastAPI belum berjalan agar seluruh dashboard tetap dapat dieksplorasi.
 * Menghasilkan foto sintetis + peta kelas + peta keyakinan + feature map MiT stage 0–3.
 */
import { metaFor } from "./foodData";
import type { RawSegmentation } from "./analysis";
import type { StageMap } from "./types";

const W = 512;
const H = 384;

interface Blob {
  cls: number;
  cx: number;
  cy: number;
  r: number;
  ax?: number;
  ay?: number;
  rot?: number;
  harm?: [number, number, number][]; // [k, amp, phase]
}

interface Scene {
  id: string;
  fileName: string;
  blobs: Blob[];
}

const bumpy = (k: number, amp: number, seed: number): [number, number, number][] => [
  [k, amp, seed],
  [2, 0.04, seed * 1.7],
  [3, 0.03, seed * 2.3],
];

export const DEMO_SCENES: Scene[] = [
  {
    id: "demo-1",
    fileName: "nasi-ayam-sayur.jpg",
    blobs: [
      { cls: 66, cx: 196, cy: 168, r: 94, ax: 1.15, ay: 0.86, rot: -0.2, harm: [[2, 0.06, 0.3], [3, 0.05, 1.2], [5, 0.03, 2]] },
      { cls: 48, cx: 322, cy: 148, r: 62, ax: 1.25, ay: 0.74, rot: 0.5, harm: [[2, 0.06, 1], [3, 0.05, 2.2]] },
      { cls: 52, cx: 332, cy: 138, r: 22, ax: 1.45, ay: 0.6, rot: 0.4, harm: [[3, 0.15, 0.5], [5, 0.1, 1.7]] },
      { cls: 87, cx: 300, cy: 250, r: 26, harm: bumpy(6, 0.12, 0.4) },
      { cls: 87, cx: 342, cy: 262, r: 24, harm: bumpy(7, 0.12, 1.4) },
      { cls: 87, cx: 270, cy: 282, r: 22, harm: bumpy(6, 0.13, 2.1) },
      { cls: 87, cx: 318, cy: 294, r: 20, harm: bumpy(5, 0.12, 0.9) },
      { cls: 84, cx: 180, cy: 276, r: 15, ay: 0.86 },
      { cls: 84, cx: 210, cy: 292, r: 15, ay: 0.86 },
      { cls: 84, cx: 150, cy: 256, r: 14, ay: 0.86 },
      { cls: 84, cx: 236, cy: 266, r: 14, ay: 0.86 },
      { cls: 84, cx: 196, cy: 250, r: 13, ay: 0.86 },
      { cls: 73, cx: 372, cy: 214, r: 24, ay: 0.9, harm: [[4, 0.03, 0.2]] },
      { cls: 73, cx: 396, cy: 246, r: 22, ay: 0.9, harm: [[4, 0.03, 1.2]] },
    ],
  },
  {
    id: "demo-2",
    fileName: "steak-kentang-salad.jpg",
    blobs: [
      { cls: 80, cx: 252, cy: 276, r: 58, ax: 1.5, ay: 0.6, rot: -0.15, harm: [[7, 0.12, 0.3], [3, 0.05, 1]] },
      { cls: 46, cx: 214, cy: 166, r: 86, ax: 1.3, ay: 0.78, rot: 0.25, harm: [[2, 0.07, 0.8], [3, 0.04, 2.1]] },
      { cls: 52, cx: 240, cy: 148, r: 30, ax: 1.6, ay: 0.5, rot: 0.3, harm: [[3, 0.12, 0.2], [5, 0.08, 1.1]] },
      { cls: 70, cx: 342, cy: 138, r: 28, harm: [[3, 0.07, 0.5], [4, 0.05, 1]] },
      { cls: 70, cx: 372, cy: 180, r: 26, harm: [[3, 0.08, 1.5], [4, 0.04, 0.3]] },
      { cls: 70, cx: 336, cy: 202, r: 27, harm: [[3, 0.07, 2.5], [4, 0.05, 2]] },
      { cls: 70, cx: 376, cy: 226, r: 24, harm: [[3, 0.07, 0.1], [4, 0.05, 1.4]] },
      { cls: 73, cx: 196, cy: 282, r: 20, ay: 0.9 },
      { cls: 59, cx: 148, cy: 236, r: 30, ax: 1.6, ay: 0.55, rot: 1.1 },
    ],
  },
  {
    id: "demo-3",
    fileName: "pasta-udang-jamur.jpg",
    blobs: [
      { cls: 64, cx: 252, cy: 196, r: 120, ax: 1.1, ay: 0.94, harm: [[3, 0.05, 0.7], [5, 0.04, 1.3], [8, 0.025, 0.2]] },
      { cls: 52, cx: 262, cy: 190, r: 46, ax: 1.2, ay: 0.85, harm: [[3, 0.14, 0.4], [6, 0.08, 1.2]] },
      { cls: 56, cx: 196, cy: 148, r: 25, ax: 1.6, ay: 0.6, rot: 0.8 },
      { cls: 56, cx: 304, cy: 142, r: 25, ax: 1.6, ay: 0.6, rot: -0.6 },
      { cls: 56, cx: 312, cy: 238, r: 24, ax: 1.6, ay: 0.6, rot: 0.3 },
      { cls: 56, cx: 204, cy: 242, r: 24, ax: 1.6, ay: 0.6, rot: -1.0 },
      { cls: 94, cx: 252, cy: 132, r: 12 },
      { cls: 94, cx: 282, cy: 256, r: 11 },
      { cls: 94, cx: 166, cy: 200, r: 12 },
      { cls: 101, cx: 236, cy: 208, r: 16 },
      { cls: 101, cx: 334, cy: 190, r: 15 },
    ],
  },
  {
    id: "demo-4",
    fileName: "sarapan-roti-telur.jpg",
    blobs: [
      { cls: 58, cx: 190, cy: 158, r: 60, ax: 1.08, harm: [[4, 0.07, 0.785], [2, 0.03, 0.3]] },
      { cls: 58, cx: 206, cy: 252, r: 52, ax: 1.08, harm: [[4, 0.07, 0.6], [2, 0.03, 1.3]] },
      { cls: 24, cx: 322, cy: 150, r: 50, harm: [[3, 0.1, 0.4], [5, 0.05, 1.1]] },
      { cls: 24, cx: 342, cy: 246, r: 46, harm: [[3, 0.1, 1.4], [5, 0.05, 0.1]] },
      { cls: 49, cx: 404, cy: 196, r: 40, ax: 1.9, ay: 0.42, rot: 1.3 },
      { cls: 28, cx: 128, cy: 222, r: 34, ax: 1.4, ay: 0.8, rot: 0.6 },
      { cls: 73, cx: 262, cy: 306, r: 18, ay: 0.9 },
    ],
  },
];

/* ---------------------------- Noise helpers ---------------------------- */
function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, oct = 3): number {
  let s = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2;
    a *= 0.5;
  }
  return s / (1 - Math.pow(0.5, oct));
}
const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Mengembalikan jarak radial ternormalisasi (0 di pusat, 1 di tepi) + koordinat lokal */
function blobSample(b: Blob, x: number, y: number): { d: number; u: number; v: number } | null {
  const dx = x - b.cx;
  const dy = y - b.cy;
  const rot = b.rot ?? 0;
  const cs = Math.cos(-rot);
  const sn = Math.sin(-rot);
  const lx = (dx * cs - dy * sn) / (b.ax ?? 1);
  const ly = (dx * sn + dy * cs) / (b.ay ?? 1);
  const dist = Math.hypot(lx, ly);
  if (dist > b.r * 1.4) return null;
  const th = Math.atan2(ly, lx);
  let rr = 1;
  for (const [k, amp, ph] of b.harm ?? []) rr += amp * Math.sin(k * th + ph);
  const R = b.r * rr;
  const d = dist / R;
  if (d > 1) return null;
  return { d, u: lx / b.r, v: ly / b.r };
}

type RGB = [number, number, number];

function texture(cls: number, x: number, y: number, d: number, u: number, v: number): RGB {
  const n1 = fbm(x * 0.08, y * 0.08);
  switch (cls) {
    case 66: {
      // nasi
      const g = vnoise(x * 0.55, y * 0.85);
      const shadow = vnoise(x * 0.32 + 9, y * 0.32) < 0.32 ? -26 : 0;
      const k = (g - 0.5) * 26 + shadow;
      return [238 + k, 234 + k, 222 + k * 0.9];
    }
    case 48: {
      // ayam
      const k = (n1 - 0.5) * 50;
      const crust = smooth(0.7, 1, d);
      return [205 + k - crust * 45, 150 + k * 0.8 - crust * 50, 88 + k * 0.5 - crust * 40];
    }
    case 52: {
      // saus
      const gloss = smooth(0.62, 0.8, vnoise(x * 0.12, y * 0.12)) * 70;
      return [125 + gloss, 28 + gloss * 0.5, 22 + gloss * 0.4];
    }
    case 87: {
      // brokoli
      const f = vnoise(x * 0.32, y * 0.32) * 0.65 + vnoise(x * 0.9, y * 0.9) * 0.35;
      return [42 + f * 50, 98 + f * 70, 38 + f * 28];
    }
    case 84: {
      // wortel
      const ring = Math.abs(d - 0.62) < 0.06 ? 22 : 0;
      const k = (n1 - 0.5) * 20 + ring;
      return [236 + k * 0.3, 120 + k, 36 + k * 0.5];
    }
    case 73: {
      // tomat
      if (d < 0.55) {
        const seed = hash(Math.floor(x / 3), Math.floor(y / 3)) > 0.9 ? 1 : 0;
        return seed ? [240, 210, 120] : [228, 86, 62];
      }
      const k = (n1 - 0.5) * 20;
      return [206 + k, 38 + k * 0.3, 34];
    }
    case 46: {
      // steak
      const line = ((u + v * 0.6) * 5 + 50) % 1 < 0.1;
      if (line && d < 0.9) return [52, 26, 20];
      const crust = smooth(0.82, 1, d);
      const k = (n1 - 0.5) * 30;
      return [118 + k - crust * 40, 54 + k * 0.5 - crust * 20, 40 + k * 0.3 - crust * 12];
    }
    case 70: {
      // kentang
      const k = (fbm(x * 0.12, y * 0.12) - 0.5) * 40;
      const gold = smooth(0.6, 1, d);
      return [226 + k - gold * 20, 186 + k - gold * 45, 112 + k * 0.6 - gold * 55];
    }
    case 80: {
      // selada
      const vein = Math.abs(Math.sin(u * 13 + n1 * 3)) < 0.1;
      const k = (n1 - 0.5) * 40;
      return vein ? [182, 222, 136] : [104 + k, 168 + k, 62 + k * 0.5];
    }
    case 59: {
      // jagung
      const kx = (x / 6) % 1;
      const ky = (y / 7) % 1;
      const kern = Math.hypot(kx - 0.5, ky - 0.5) < 0.42;
      return kern ? [246, 206 + (n1 - 0.5) * 20, 72] : [186, 146, 40];
    }
    case 64: {
      // pasta
      const s = Math.sin((u * 0.8 + v * 0.6) * 38 + n1 * 7);
      const gap = s < -0.75 ? -48 : 0;
      return [232 + s * 12 + gap, 200 + s * 12 + gap, 128 + s * 8 + gap * 0.7];
    }
    case 56: {
      // udang
      const stripe = Math.sin(u * 16) > 0.75 ? 1 : 0;
      const k = (n1 - 0.5) * 24;
      return stripe ? [250, 214, 196] : [244 + k * 0.2, 136 + k, 96 + k * 0.6];
    }
    case 94: {
      // paprika
      const gloss = d < 0.35 && u < 0 && v < 0 ? 50 : 0;
      return [212 + gloss * 0.5, 40 + gloss, 38 + gloss];
    }
    case 101: {
      // jamur
      const gill = Math.abs(d - 0.5) < 0.18 ? -40 : 0;
      const k = (n1 - 0.5) * 22 + gill;
      return [214 + k, 196 + k, 172 + k];
    }
    case 24: {
      // telur
      if (d < 0.42) {
        const hl = smooth(0.2, 0, Math.hypot(u + 0.12, v + 0.12)) * 40;
        return [250, 176 + hl, 36 + hl];
      }
      const k = (n1 - 0.5) * 8;
      return [248 + k, 246 + k, 240 + k];
    }
    case 58: {
      // roti
      if (d > 0.82) return [146 + (n1 - 0.5) * 30, 88, 46];
      const pore = vnoise(x * 0.5, y * 0.5) < 0.22 ? -38 : 0;
      const k = (n1 - 0.5) * 24 + pore;
      return [214 + k, 168 + k, 108 + k * 0.7];
    }
    case 49: {
      // sosis
      const hl = Math.abs(v + 0.25) < 0.08 ? 50 : 0;
      const k = (n1 - 0.5) * 24;
      return [168 + k + hl, 72 + k * 0.5 + hl * 0.7, 52 + hl * 0.6];
    }
    case 28: {
      // alpukat
      if (d > 0.88) return [52, 74, 30];
      const c = smooth(0.8, 0, d) * 40;
      return [150 + c, 192 + c * 0.6, 82 + c * 0.2];
    }
    default: {
      const k = (n1 - 0.5) * 30;
      return [180 + k, 160 + k, 140 + k];
    }
  }
}

function sceneSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h % 1000);
}

export function generateDemo(sceneIndex: number): RawSegmentation {
  const scene = DEMO_SCENES[sceneIndex % DEMO_SCENES.length];
  const seed = sceneSeed(scene.id);
  const mask = new Uint8Array(W * H);
  const conf = new Uint8Array(W * H);
  const dArr = new Float32Array(W * H);
  const lum = new Float32Array(W * H);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  const px = img.data;

  const plateCx = 256;
  const plateCy = 194;
  const plateR = 178;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let hit: { cls: number; d: number; u: number; v: number } | null = null;
      for (const b of scene.blobs) {
        const s = blobSample(b, x, y);
        if (s) hit = { cls: b.cls, ...s };
      }

      let rgb: RGB;
      let c: number;
      if (hit) {
        rgb = texture(hit.cls, x + seed, y + seed, hit.d, hit.u, hit.v);
        // Pencahayaan dari kiri-atas + penggelapan tepi
        const light = 1 + 0.1 * (-hit.u - hit.v) * 0.5;
        const edge = 1 - smooth(0.82, 1, hit.d) * 0.22;
        rgb = [rgb[0] * light * edge, rgb[1] * light * edge, rgb[2] * light * edge];
        mask[i] = hit.cls;
        dArr[i] = hit.d;
        c = 0.95 - 0.42 * smooth(0.7, 1, hit.d) + (vnoise(x * 0.06 + seed, y * 0.06) - 0.5) * 0.14;
      } else {
        const pd = Math.hypot((x - plateCx) / plateR, (y - plateCy) / (plateR * 0.9));
        // bayangan makanan di atas piring
        let shadow = 0;
        for (const b of scene.blobs) {
          if (blobSample(b, x - 6, y - 8)) {
            shadow = 1;
            break;
          }
        }
        if (pd < 1) {
          const rim = smooth(0.84, 0.9, pd) * (1 - smooth(0.96, 1, pd));
          const base = 244 - pd * 14 - rim * 10;
          const k = (vnoise(x * 0.05, y * 0.05) - 0.5) * 4;
          const sh = shadow ? 0.84 : 1;
          rgb = [(base + k) * sh, (base - 1 + k) * sh, (base - 5 + k) * sh];
          c = shadow ? 0.62 + vnoise(x * 0.1, y * 0.1) * 0.15 : 0.86 + (vnoise(x * 0.04, y * 0.04) - 0.5) * 0.1;
        } else {
          const stripe = Math.sin(y * 0.045 + fbm(x * 0.01, y * 0.08) * 4) * 12;
          const grain = (vnoise(x * 0.4, y * 0.04) - 0.5) * 14;
          const plateShadow = pd < 1.08 ? 0.62 + (pd - 1) * 4.5 : 1;
          const k = stripe + grain;
          rgb = [(58 + k) * plateShadow, (40 + k * 0.7) * plateShadow, (28 + k * 0.5) * plateShadow];
          c = 0.95 + (vnoise(x * 0.05, y * 0.05) - 0.5) * 0.06;
        }
      }

      // vignette
      const vg = 1 - 0.32 * Math.pow(Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2)) / 1.414, 2);
      const r = clamp(rgb[0] * vg, 0, 255);
      const g = clamp(rgb[1] * vg, 0, 255);
      const bl = clamp(rgb[2] * vg, 0, 255);
      px[i * 4] = r;
      px[i * 4 + 1] = g;
      px[i * 4 + 2] = bl;
      px[i * 4 + 3] = 255;
      lum[i] = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
      conf[i] = Math.round(clamp(c, 0.3, 0.995) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const photoUrl = canvas.toDataURL("image/jpeg", 0.92);

  // ---------- Feature map MiT stage 0–3 (simulasi) ----------
  const stageSizes = [64, 32, 16, 8];
  const channels = [32, 64, 160, 256];
  const stages: StageMap[] = stageSizes.map((s, si) => {
    const data = new Float32Array(s * s);
    for (let gy = 0; gy < s; gy++) {
      for (let gx = 0; gx < s; gx++) {
        const sx = Math.min(W - 3, Math.max(2, Math.round(((gx + 0.5) / s) * W)));
        const sy = Math.min(H - 3, Math.max(2, Math.round(((gy + 0.5) / s) * H)));
        const i = sy * W + sx;
        const step = 2 + si * 3;
        const ex = Math.abs(lum[Math.min(W * H - 1, i + step)] - lum[Math.max(0, i - step)]);
        const ey = Math.abs(lum[Math.min(W * H - 1, i + step * W)] - lum[Math.max(0, i - step * W)]);
        const edge = Math.min(1, (ex + ey) * 2.2);
        const food = mask[i] ? 1 : 0;
        const cw = mask[i] ? 0.45 + hash(mask[i], 7) * 0.55 : 0.1;
        const tex = vnoise(sx * 0.15, sy * 0.15);
        let a: number;
        if (si === 0) a = edge * 0.75 + tex * 0.25;
        else if (si === 1) a = edge * 0.45 + food * (0.3 + tex * 0.25);
        else if (si === 2) a = food * cw * (1 - dArr[i] * 0.5) + edge * 0.15;
        else a = food * (1 - dArr[i] * dArr[i]) * cw + 0.05;
        data[gy * s + gx] = a;
      }
    }
    let mx = 0;
    for (const v of data) mx = Math.max(mx, v);
    const out = new Uint8ClampedArray(s * s);
    for (let k = 0; k < data.length; k++) out[k] = (data[k] / (mx || 1)) * 255;
    return { w: s, h: s, shape: [channels[si], s, s], data: out };
  });

  const ids = Array.from(new Set(scene.blobs.map((b) => b.cls)));
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  return {
    id: scene.id,
    fileName: scene.fileName,
    source: "demo",
    width: W,
    height: H,
    origWidth: 4032,
    origHeight: 3024,
    photoUrl,
    mask,
    conf,
    classes: ids.map(metaFor),
    stages,
    timing: { preprocess: rnd(2.4, 4.2), inference: rnd(17, 26), postprocess: rnd(5, 9) },
    device: "demo",
    deviceName: "Simulasi Browser (backend offline)",
    inputTensor: [1, 3, 256, 256],
  };
}
