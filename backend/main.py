"""
Footrition AI — SegFormer Food Segmentation API
Menyajikan peta kelas (mask), peta keyakinan (confidence), dan peta aktivasi per stage
MiT-B0 agar frontend Next.js dapat merender overlay, heatmap, dan inspektor piksel.
"""
import base64
import io
import json
import platform
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from transformers import SegformerConfig, SegformerForSemanticSegmentation

app = FastAPI(title="Footrition SegFormer API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://footrition.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent.parent
MASTER_DIR = BASE_DIR / "master"
DB_PATH = MASTER_DIR / "nutrition_db.json"
SEGFORMER_PATH = MASTER_DIR / "model_foodseg.pth"

# Resolusi input sama persis seperti saat training (Resize 256x256 + ToTensor, tanpa normalisasi)
INPUT_SIZE = 256
# Resolusi kerja peta yang dikirim ke frontend (sisi terpanjang)
WORK_MAX_SIDE = 512
NUM_LABELS = 104
SKIP_CLASSES = {0, 103}  # background & other ingredients

FOODSEG103_ID2LABEL = {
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
}

_cache: dict = {}


def get_device() -> str:
    return "cuda" if torch.cuda.is_available() else "cpu"


def device_info() -> dict:
    dev = get_device()
    info = {
        "device": dev,
        "device_name": torch.cuda.get_device_name(0) if dev == "cuda" else (platform.processor() or "CPU"),
        "torch_version": torch.__version__,
        "cuda_version": torch.version.cuda if dev == "cuda" else None,
        "python_version": platform.python_version(),
    }
    if dev == "cuda":
        props = torch.cuda.get_device_properties(0)
        info["vram_gb"] = round(props.total_memory / (1024 ** 3), 1)
    return info


def get_nutrition_db() -> dict:
    if "db" not in _cache:
        if not DB_PATH.exists():
            raise HTTPException(status_code=500, detail=f"Database tidak ditemukan: {DB_PATH}")
        with open(DB_PATH, "r", encoding="utf-8") as f:
            _cache["db"] = json.load(f)
    return _cache["db"]


def get_segformer_model():
    if "segformer" not in _cache:
        if not SEGFORMER_PATH.exists():
            raise HTTPException(status_code=500, detail=f"Bobot SegFormer tidak ditemukan: {SEGFORMER_PATH}")
        device = get_device()
        # Konfigurasi default SegformerConfig = arsitektur MiT-B0 (hidden 32/64/160/256, decoder 256)
        config = SegformerConfig(num_labels=NUM_LABELS)
        model = SegformerForSemanticSegmentation(config)
        ckpt = torch.load(str(SEGFORMER_PATH), map_location=device, weights_only=False)
        if isinstance(ckpt, dict):
            state_dict = ckpt.get("model_state_dict") or ckpt.get("state_dict") or ckpt
        else:
            state_dict = ckpt
        model.load_state_dict(state_dict)
        model.to(device).eval()
        _cache["segformer"] = (model, device)
    return _cache["segformer"]


def lookup_nutrition(label: str, db: dict) -> tuple[str | None, dict | None]:
    candidates = [
        label,
        label.replace(" ", "_"),
        "mushroom" if ("mushroom" in label or label == "shiitake") else "",
        "lettuce" if label == "salad" else "",
    ]
    for key in candidates:
        if key and key in db:
            return key, db[key]
    return None, None


def png_b64(arr: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def normalize_to_uint8(x: np.ndarray) -> np.ndarray:
    lo, hi = float(np.percentile(x, 1)), float(np.percentile(x, 99))
    y = np.clip((x - lo) / (hi - lo + 1e-8), 0.0, 1.0)
    return (y * 255).astype(np.uint8)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model_file": SEGFORMER_PATH.name,
        "model_found": SEGFORMER_PATH.exists(),
        "model_loaded": "segformer" in _cache,
        "num_labels": NUM_LABELS,
        "input_size": INPUT_SIZE,
        **device_info(),
    }


@app.post("/api/segment")
async def segment(
    file: UploadFile = File(...),
    min_area_pct: float = Form(0.8),
):
    raw = await file.read()
    try:
        image_pil = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="File bukan gambar yang valid.")

    db = get_nutrition_db()
    model, device = get_segformer_model()

    orig_w, orig_h = image_pil.size
    scale = min(1.0, WORK_MAX_SIDE / max(orig_w, orig_h))
    work_w, work_h = max(1, round(orig_w * scale)), max(1, round(orig_h * scale))

    # --- Pra-pemrosesan ---
    t0 = time.perf_counter()
    resized = image_pil.resize((INPUT_SIZE, INPUT_SIZE), Image.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    pixel_values = torch.from_numpy(arr.transpose(2, 0, 1)).unsqueeze(0).to(device)
    t1 = time.perf_counter()

    # --- Inferensi ---
    with torch.no_grad():
        outputs = model(pixel_values=pixel_values, output_hidden_states=True)
        if device == "cuda":
            torch.cuda.synchronize()
    t2 = time.perf_counter()

    # --- Pasca-pemrosesan ---
    with torch.no_grad():
        logits = F.interpolate(outputs.logits, size=(work_h, work_w), mode="bilinear", align_corners=False)
        probs = torch.softmax(logits, dim=1)
        conf_map, pred_map = probs.max(dim=1)
        pred_np = pred_map.squeeze(0).cpu().numpy().astype(np.uint8)
        conf_np = conf_map.squeeze(0).cpu().numpy()

        stage_pngs = []
        hidden_states = getattr(outputs, "hidden_states", None) or ()
        for hs in list(hidden_states)[:4]:
            if hs.dim() == 3:  # (B, N, C) -> tidak terduga, lewati
                continue
            act = hs[0].abs().mean(dim=0).cpu().numpy()
            stage_pngs.append({
                "shape": list(hs.shape[1:]),
                "png": png_b64(normalize_to_uint8(act)),
            })

    total = work_w * work_h
    min_pixels = int(total * (min_area_pct / 100.0))
    classes = []
    filtered = pred_np.copy()
    for cls_id in np.unique(pred_np):
        cid = int(cls_id)
        mask = pred_np == cls_id
        count = int(mask.sum())
        if cid in SKIP_CLASSES or count < min_pixels:
            filtered[mask] = 0
            continue
        label = FOODSEG103_ID2LABEL.get(cid, f"class_{cid}")
        key, nut = lookup_nutrition(label, db)
        classes.append({
            "id": cid,
            "label": label,
            "key": key,
            "pixels": count,
            "coverage_pct": round(count / total * 100, 3),
            "mean_conf": round(float(conf_np[mask].mean()), 4),
            "nutrition": nut,
        })
    classes.sort(key=lambda c: -c["pixels"])
    t3 = time.perf_counter()

    return {
        "width": work_w,
        "height": work_h,
        "orig_width": orig_w,
        "orig_height": orig_h,
        "classes": classes,
        "mask_png": png_b64(filtered),
        "conf_png": png_b64((conf_np * 255).astype(np.uint8)),
        "stages": stage_pngs,
        "timing": {
            "preprocess_ms": round((t1 - t0) * 1000, 2),
            "inference_ms": round((t2 - t1) * 1000, 2),
            "postprocess_ms": round((t3 - t2) * 1000, 2),
        },
        "input_tensor": [1, 3, INPUT_SIZE, INPUT_SIZE],
        **device_info(),
    }
