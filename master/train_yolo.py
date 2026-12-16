from ultralytics import YOLO


def main():
    # Gunakan pretrained YOLOv8n-seg (ringan & cepat untuk target 4 hari)
    model = YOLO("yolov8n-seg.pt")

    # Pastikan path data.yaml mengarah ke dataset hasil ekspor Roboflow (format YOLOv8)
    model.train(
        data="dataset/data.yaml",
        epochs=60,
        imgsz=640,
        batch=16,
        patience=15,
        project="runs/segment",
        name="healthy_food_seg",
        device=0,  # ubah ke "cpu" jika tidak ada GPU
    )


if __name__ == "__main__":
    main()