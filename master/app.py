import json
from pathlib import Path

import cv2
import numpy as np
import pandas as pd
import streamlit as st
import torch
from PIL import Image
from torchvision import transforms
from transformers import (
    AutoImageProcessor,
    AutoModelForDepthEstimation,
    SegformerForSemanticSegmentation,
)
from ultralytics import YOLO


st.set_page_config(
    page_title="Estimasi Kalori & Volume Makanan",
    page_icon="🥗",
    layout="wide",
)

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


@st.cache_resource
def load_nutrition_db(db_path: str = "nutrition_db.json") -> dict:
    path = Path(db_path)
    if not path.exists():
        st.error(f"File `{db_path}` tidak ditemukan di folder proyek.")
        return {}
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


@st.cache_resource
def load_yolo_model(weights_path: str) -> YOLO:
    return YOLO(weights_path)


@st.cache_resource
def load_segformer_model(pth_path: str):
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = SegformerForSemanticSegmentation.from_pretrained(
        "nvidia/mit-b0",
        num_labels=104,
        ignore_mismatched_sizes=True,
    )
    checkpoint = torch.load(pth_path, map_location=device)
    if isinstance(checkpoint, dict):
        state_dict = checkpoint.get("model_state_dict") or checkpoint.get("state_dict") or checkpoint
    else:
        state_dict = checkpoint
    model.load_state_dict(state_dict)
    model.to(device).eval()
    return model, device


@st.cache_resource
def load_depth_model():
    model_id = "depth-anything/Depth-Anything-V2-Small-hf"
    processor = AutoImageProcessor.from_pretrained(model_id)
    model = AutoModelForDepthEstimation.from_pretrained(model_id)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model.to(device).eval()
    return processor, model, device


def estimate_depth_map(image_pil: Image.Image, processor, model, device) -> np.ndarray:
    """Menghasilkan depth map ternormalisasi [0..1] (nilai lebih besar = lebih dekat ke kamera)."""
    inputs = processor(images=image_pil, return_tensors="pt").to(device)
    with torch.no_grad():
        outputs = model(**inputs)
        predicted_depth = outputs.predicted_depth

    prediction = torch.nn.functional.interpolate(
        predicted_depth.unsqueeze(1),
        size=image_pil.size[::-1],
        mode="bicubic",
        align_corners=False,
    ).squeeze()

    depth_np = prediction.cpu().numpy()
    depth_norm = (depth_np - depth_np.min()) / (depth_np.max() - depth_np.min() + 1e-8)
    return depth_norm


def box_to_ellipse_mask(box_xyxy: np.ndarray, h: int, w: int) -> np.ndarray:
    x1, y1, x2, y2 = [int(round(v)) for v in box_xyxy]
    mask = np.zeros((h, w), dtype=np.uint8)
    cx = max(0, min(w - 1, (x1 + x2) // 2))
    cy = max(0, min(h - 1, (y1 + y2) // 2))
    ax = max(1, (x2 - x1) // 2)
    ay = max(1, (y2 - y1) // 2)
    cv2.ellipse(mask, (cx, cy), (ax, ay), 0, 0, 360, 1, thickness=-1)
    return mask.astype(bool)


def lookup_nutrition(label: str, nutrition_db: dict) -> dict | None:
    """Mencocokkan label FoodSeg103 dengan kunci di nutrition_db.json."""
    candidates = [
        label,
        label.replace(" ", "_"),
        "mushroom" if "mushroom" in label or label == "shiitake" else "",
        "lettuce" if label == "salad" else "",
    ]
    for key in candidates:
        if key and key in nutrition_db:
            return nutrition_db[key]
    return None


def compute_cm_per_pixel(
    masks_list: list[np.ndarray],
    labels_list: list[str],
    plate_diameter_cm: float,
    img_width: int,
    photo_width_cm: float,
    plate_label: str = "piring",
) -> tuple[float, bool]:
    for mask, label in zip(masks_list, labels_list):
        if label.lower() == plate_label.lower():
            ys, xs = np.where(mask)
            if len(xs) > 0:
                pixel_diameter = max(xs.max() - xs.min(), ys.max() - ys.min())
                if pixel_diameter > 10:
                    return plate_diameter_cm / float(pixel_diameter), True
    return photo_width_cm / float(img_width), False


def build_nutrition_rows(
    mask_list: list[np.ndarray],
    labels_list: list[str],
    confs_list: list[float],
    depth_norm: np.ndarray,
    nutrition_db: dict,
    plate_diameter_cm: float,
    photo_width_cm: float,
    max_food_height_cm: float,
    img_width: int,
) -> tuple[pd.DataFrame, bool]:
    cm_per_px, plate_detected = compute_cm_per_pixel(
        mask_list,
        labels_list,
        plate_diameter_cm,
        img_width,
        photo_width_cm,
    )
    area_per_px_cm2 = cm_per_px ** 2
    plate_base_depth = float(np.percentile(depth_norm, 20))

    rows = []
    for mask, label, conf in zip(mask_list, labels_list, confs_list):
        if label.lower() == "piring":
            continue

        pixel_count = int(np.sum(mask))
        if pixel_count == 0:
            continue

        area_cm2 = pixel_count * area_per_px_cm2
        rel_height = np.clip(depth_norm[mask] - plate_base_depth, 0.02, 1.0)
        mean_height_cm = float(np.mean(rel_height)) * max_food_height_cm
        volume_cm3 = area_cm2 * mean_height_cm

        info = lookup_nutrition(label, nutrition_db)
        if info:
            mass_g = volume_cm3 * info["density_g_per_cm3"]
            factor = mass_g / 100.0
            calories = info["calories_per_100g"] * factor
            protein = info["protein_per_100g"] * factor
            fat = info["fat_per_100g"] * factor
            carbs = info["carbs_per_100g"] * factor
            display_name = info["display_name"]
        else:
            mass_g = volume_cm3 * 0.90
            calories = protein = fat = carbs = 0.0
            display_name = f"{label} (belum ada di nutrition_db)"

        rows.append(
            {
                "Komponen": display_name,
                "Label": label,
                "Confidence": round(conf, 2),
                "Luas (cm²)": round(area_cm2, 1),
                "Volume (cm³)": round(volume_cm3, 1),
                "Berat (g)": round(mass_g, 1),
                "Kalori (kkal)": round(calories, 1),
                "Protein (g)": round(protein, 1),
                "Lemak (g)": round(fat, 1),
                "Karbo (g)": round(carbs, 1),
            }
        )

    return pd.DataFrame(rows), plate_detected


def run_yolo_pipeline(
    pil_rgb: Image.Image,
    yolo_model: YOLO,
    depth_bundle,
    nutrition_db: dict,
    conf_thresh: float,
    plate_diameter_cm: float,
    photo_width_cm: float,
    max_food_height_cm: float,
):
    processor, depth_model, device = depth_bundle
    img_rgb = np.array(pil_rgb)
    h, w, _ = img_rgb.shape

    results = yolo_model.predict(pil_rgb, conf=conf_thresh, verbose=False)[0]
    annotated_bgr = results.plot()
    annotated_rgb = cv2.cvtColor(annotated_bgr, cv2.COLOR_BGR2RGB)

    depth_norm = estimate_depth_map(pil_rgb, processor, depth_model, device)
    depth_uint8 = (depth_norm * 255).astype(np.uint8)
    depth_heatmap = cv2.cvtColor(cv2.applyColorMap(depth_uint8, cv2.COLORMAP_INFERNO), cv2.COLOR_BGR2RGB)

    if results.boxes is None or len(results.boxes) == 0:
        return annotated_rgb, depth_heatmap, pd.DataFrame(), False

    boxes_xyxy = results.boxes.xyxy.cpu().numpy()
    class_ids = results.boxes.cls.cpu().numpy().astype(int).tolist()
    confs_list = results.boxes.conf.cpu().numpy().tolist()
    labels_list = [results.names.get(cid, str(cid)) for cid in class_ids]

    mask_list: list[np.ndarray] = []
    if results.masks is not None:
        raw_masks = results.masks.data.cpu().numpy()
        for m in raw_masks:
            if m.shape != (h, w):
                m = cv2.resize(m, (w, h), interpolation=cv2.INTER_NEAREST)
            mask_list.append(m > 0.5)
    else:
        for box in boxes_xyxy:
            mask_list.append(box_to_ellipse_mask(box, h, w))

    df_res, plate_detected = build_nutrition_rows(
        mask_list, labels_list, confs_list, depth_norm, nutrition_db,
        plate_diameter_cm, photo_width_cm, max_food_height_cm, w,
    )
    return annotated_rgb, depth_heatmap, df_res, plate_detected


def run_segformer_pipeline(
    pil_rgb: Image.Image,
    segformer_bundle,
    depth_bundle,
    nutrition_db: dict,
    plate_diameter_cm: float,
    photo_width_cm: float,
    max_food_height_cm: float,
    min_area_pct: float = 0.008,
):
    seg_model, seg_device = segformer_bundle
    processor, depth_model, depth_device = depth_bundle
    img_rgb = np.array(pil_rgb)
    h, w, _ = img_rgb.shape

    # Preprocessing persis sama seperti saat training (Resize 256x256 + ToTensor)
    preprocess = transforms.Compose([
        transforms.Resize((256, 256)),
        transforms.ToTensor(),
    ])
    pixel_values = preprocess(pil_rgb).unsqueeze(0).to(seg_device)

    with torch.no_grad():
        logits = seg_model(pixel_values=pixel_values).logits
        probs = torch.softmax(
            torch.nn.functional.interpolate(logits, size=(h, w), mode="bilinear", align_corners=False),
            dim=1,
        )
        conf_map, pred_map = probs.max(dim=1)
        pred_np = pred_map.squeeze().cpu().numpy()
        conf_np = conf_map.squeeze().cpu().numpy()

    depth_norm = estimate_depth_map(pil_rgb, processor, depth_model, depth_device)
    depth_uint8 = (depth_norm * 255).astype(np.uint8)
    depth_heatmap = cv2.cvtColor(cv2.applyColorMap(depth_uint8, cv2.COLORMAP_INFERNO), cv2.COLOR_BGR2RGB)

    overlay = img_rgb.copy()
    mask_list: list[np.ndarray] = []
    labels_list: list[str] = []
    confs_list: list[float] = []

    rng = np.random.default_rng(42)
    min_pixels = int(h * w * min_area_pct)

    for cls_id in np.unique(pred_np):
        if cls_id in (0, 103):  # skip background & other ingredients
            continue
        mask = pred_np == cls_id
        if int(np.sum(mask)) < min_pixels:
            continue

        label = FOODSEG103_ID2LABEL.get(int(cls_id), f"class_{cls_id}")
        mean_conf = float(np.mean(conf_np[mask]))
        color = rng.integers(50, 255, size=3, dtype=np.uint8)
        overlay[mask] = (0.55 * overlay[mask] + 0.45 * color).astype(np.uint8)

        ys, xs = np.where(mask)
        cy, cx = int(np.mean(ys)), int(np.mean(xs))
        cv2.putText(
            overlay,
            f"{label} {mean_conf:.2f}",
            (max(5, cx - 40), max(20, cy)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (255, 255, 255),
            2,
            cv2.LINE_AA,
        )

        mask_list.append(mask)
        labels_list.append(label)
        confs_list.append(mean_conf)

    if not mask_list:
        return overlay, depth_heatmap, pd.DataFrame(), False

    df_res, plate_detected = build_nutrition_rows(
        mask_list, labels_list, confs_list, depth_norm, nutrition_db,
        plate_diameter_cm, photo_width_cm, max_food_height_cm, w,
    )
    return overlay, depth_heatmap, df_res, plate_detected


def main():
    st.title("🥗 Pengenalan Komponen Makanan & Estimasi Volume Kalori")
    st.caption("Pipeline: YOLOv8-Seg / SegFormer (104 Kelas) + Depth Anything V2 + Database Nutrisi USDA")

    with st.sidebar:
        st.header("Pengaturan Model & Kalibrasi")
        model_choice = st.radio(
            "Pilih Model Segmentasi",
            ["YOLOv8-Seg (best.pt)", "SegFormer 104 Kelas (model_foodseg.pth)"],
        )

        if model_choice.startswith("YOLOv8"):
            weights_path = st.text_input("Path Model YOLO (.pt)", value="best.pt")
            if not Path(weights_path).exists():
                st.warning("`best.pt` belum ditemukan, memakai `yolov8n.pt` untuk mode uji coba.")
                weights_path = "yolov8n.pt"
            conf_thresh = st.slider("Confidence Threshold", 0.10, 0.90, 0.35, 0.05)
        else:
            pth_path = st.text_input("Path Model SegFormer (.pth)", value="model_foodseg.pth")
            min_area_pct = st.slider("Filter Area Minimum (%)", 0.2, 5.0, 0.8, 0.2) / 100.0

        plate_diameter_cm = st.number_input("Diameter Piring Referensi (cm)", min_value=10.0, max_value=40.0, value=24.0, step=0.5)
        photo_width_cm = st.number_input(
            "Estimasi Lebar Frame Foto (cm)",
            min_value=15.0,
            max_value=80.0,
            value=25.0,
            step=1.0,
            help="Dipakai jika label `piring` tidak ada di model.",
        )
        max_food_height_cm = st.number_input(
            "Faktor Kalibrasi Tinggi Maks (cm)",
            min_value=1.0,
            max_value=15.0,
            value=4.0,
            step=0.5,
            help="Sesuaikan angka ini berdasarkan uji timbangan dapur.",
        )

    nutrition_db = load_nutrition_db("nutrition_db.json")
    uploaded_file = st.file_uploader("Upload foto makanan di atas piring", type=["jpg", "jpeg", "png"])

    if uploaded_file is not None:
        image_pil = Image.open(uploaded_file)
        pil_rgb = image_pil.convert("RGB")

        with st.spinner("Memproses segmentasi dan estimasi kedalaman..."):
            depth_bundle = load_depth_model()
            if model_choice.startswith("YOLOv8"):
                yolo_model = load_yolo_model(weights_path)
                annotated_rgb, depth_heatmap, df_res, plate_detected = run_yolo_pipeline(
                    pil_rgb, yolo_model, depth_bundle, nutrition_db,
                    conf_thresh, plate_diameter_cm, photo_width_cm, max_food_height_cm,
                )
            else:
                if not Path(pth_path).exists():
                    st.error(f"File `{pth_path}` tidak ditemukan di folder proyek.")
                    return
                segformer_bundle = load_segformer_model(pth_path)
                annotated_rgb, depth_heatmap, df_res, plate_detected = run_segformer_pipeline(
                    pil_rgb, segformer_bundle, depth_bundle, nutrition_db,
                    plate_diameter_cm, photo_width_cm, max_food_height_cm, min_area_pct,
                )

        if plate_detected:
            st.success(f"Piring referensi terdeteksi (kalibrasi diameter {plate_diameter_cm} cm aktif).")
        else:
            st.info(f"Memakai estimasi skala lebar frame foto {photo_width_cm} cm.")

        col1, col2, col3 = st.columns(3)
        with col1:
            st.image(image_pil, caption="Foto Asli", width="stretch")
        with col2:
            st.image(annotated_rgb, caption=f"Segmentasi ({model_choice.split(' ')[0]})", width="stretch")
        with col3:
            st.image(depth_heatmap, caption="Depth Map (Depth Anything V2)", width="stretch")

        st.subheader("Rincian Estimasi Volume & Nutrisi")
        if df_res.empty:
            st.warning("Belum ada komponen makanan yang terdeteksi. Coba turunkan threshold atau filter area.")
        else:
            m1, m2, m3, m4 = st.columns(4)
            m1.metric("Total Kalori", f"{df_res['Kalori (kkal)'].sum():.1f} kkal")
            m2.metric("Total Protein", f"{df_res['Protein (g)'].sum():.1f} g")
            m3.metric("Total Lemak", f"{df_res['Lemak (g)'].sum():.1f} g")
            m4.metric("Total Karbohidrat", f"{df_res['Karbo (g)'].sum():.1f} g")

            st.dataframe(df_res, width="stretch")


if __name__ == "__main__":
    main()