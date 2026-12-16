"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildAnalysis } from "@/lib/analysis";
import { fetchHealth, segmentImage } from "@/lib/api";
import { DEMO_SCENES, generateDemo } from "@/lib/demo";
import { DIET_PRESETS } from "@/lib/foodData";
import type { Analysis, HealthInfo, ViewMode } from "@/lib/types";
import { CommandPalette } from "./CommandPalette";
import { CompositionCard } from "./CompositionCard";
import { DropzoneOverlay } from "./DropzoneOverlay";
import { FooterBar } from "./FooterBar";
import { KpiCard } from "./KpiCard";
import { MacroTrendCard } from "./MacroTrendCard";
import { MicroTelemetryCard } from "./MicroTelemetryCard";
import { DashContext, type ExportFormat } from "./store";
import { TopBar } from "./TopBar";
import { ViewportCard } from "./ViewportCard";
import { WeeklyHeatmapCard } from "./WeeklyHeatmapCard";

function downloadBlob(content: string, fileName: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function Dashboard() {
  const [history, setHistory] = useState<Analysis[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [hovered, setHovered] = useState<number | null>(null);
  const [isolated, setIsolated] = useState<number | null>(null);

  const [viewMode, setViewModeState] = useState<ViewMode>("overlay");
  const [stage, setStageState] = useState<number>(2);
  const [opacity, setOpacity] = useState<number>(0.72);
  const [contour, setContour] = useState<boolean>(true);
  const [compare, setCompare] = useState<boolean>(false);

  const [scanKey, setScanKey] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [dietId, setDietId] = useState<string>(DIET_PRESETS[0].id);
  const [rangeDays, setRangeDays] = useState<number>(7);
  const [health, setHealth] = useState<HealthInfo>({ online: false });
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [dragging, setDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  // Inisialisasi sampel demo di sisi klien agar langsung bisa dieksplorasi
  useEffect(() => {
    const demos = DEMO_SCENES.map((_, idx) => buildAnalysis(generateDemo(idx)));
    setHistory(demos);
    setActiveId(demos[0].id);
    setScanKey((k) => k + 1);
  }, []);

  // Cek kesehatan backend FastAPI secara berkala
  const refreshHealth = useCallback(async () => {
    const h = await fetchHealth();
    setHealth(h);
  }, []);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      const h = await fetchHealth();
      if (mounted) setHealth(h);
    };
    check();
    const timer = setInterval(check, 15000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  // Pintasan Ctrl+K / Cmd+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const analysis = useMemo(
    () => history.find((h) => h.id === activeId) ?? history[0] ?? null,
    [history, activeId],
  );

  const diet = useMemo(
    () => DIET_PRESETS.find((p) => p.id === dietId) ?? DIET_PRESETS[0],
    [dietId],
  );

  const selectAnalysis = useCallback((id: string) => {
    setActiveId(id);
    setIsolated(null);
    setHovered(null);
    setScanKey((k) => k + 1);
  }, []);

  const toggleIsolate = useCallback((id: number) => {
    setIsolated((cur) => (cur === id ? null : id));
  }, []);

  const setViewMode = useCallback((m: ViewMode) => {
    setViewModeState(m);
    setScanKey((k) => k + 1);
  }, []);

  const setStage = useCallback((s: number) => {
    setStageState(s);
    setScanKey((k) => k + 1);
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setNotice("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      const raw = await segmentImage(file, 0.8);
      const next = buildAnalysis(raw);
      setHistory((prev) => [next, ...prev]);
      setActiveId(next.id);
      setIsolated(null);
      setScanKey((k) => k + 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memproses gambar.";
      setNotice(
        `Backend FastAPI (localhost:8000) tidak merespons (${msg}). Jalankan server backend untuk inferensi langsung model_foodseg.pth.`,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const exportData = useCallback(
    (format: ExportFormat) => {
      if (!analysis) return;
      const base = analysis.fileName.replace(/\.[^.]+$/, "");
      if (format === "pdf") {
        window.print();
        return;
      }
      if (format === "json") {
        const payload = {
          fileName: analysis.fileName,
          model: "SegFormer MiT-B0 (model_foodseg)",
          resolution: { width: analysis.origWidth, height: analysis.origHeight },
          totals: analysis.totals,
          timingMs: analysis.timing,
          classes: analysis.classes.map((c) => ({
            id: c.id,
            label: c.label,
            nama: c.name,
            kategori: c.category,
            porsiPersen: Number(c.sharePct.toFixed(2)),
            beratGram: Number(c.weightG.toFixed(1)),
            kalori: Number(c.kcal.toFixed(1)),
            protein: Number(c.protein.toFixed(1)),
            lemak: Number(c.fat.toFixed(1)),
            karbohidrat: Number(c.carbs.toFixed(1)),
            serat: Number(c.fiber.toFixed(1)),
            gula: Number(c.sugar.toFixed(1)),
            natriumMg: Math.round(c.sodium),
            keyakinan: Number(c.meanConf.toFixed(3)),
          })),
        };
        downloadBlob(JSON.stringify(payload, null, 2), `${base}-nutrisi.json`, "application/json");
      } else if (format === "csv") {
        const header = "ID,Nama,Label,Porsi(%),Berat(g),Kalori(kkal),Protein(g),Lemak(g),Karbo(g),Serat(g),Gula(g),Natrium(mg),Keyakinan";
        const rows = analysis.classes.map((c) =>
          [
            c.id,
            `"${c.name}"`,
            `"${c.label}"`,
            c.sharePct.toFixed(2),
            c.weightG.toFixed(1),
            c.kcal.toFixed(1),
            c.protein.toFixed(1),
            c.fat.toFixed(1),
            c.carbs.toFixed(1),
            c.fiber.toFixed(1),
            c.sugar.toFixed(1),
            Math.round(c.sodium),
            c.meanConf.toFixed(3),
          ].join(","),
        );
        downloadBlob([header, ...rows].join("\n"), `${base}-nutrisi.csv`, "text/csv;charset=utf-8;");
      }
    },
    [analysis],
  );

  // Full-screen drag & drop
  useEffect(() => {
    const onEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragDepth.current++;
      setDragging(true);
    };
    const onOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
    };
    const onLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) uploadFile(file);
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [uploadFile]);

  const focus = isolated !== null ? isolated : hovered;

  const value = useMemo(
    () => ({
      analysis,
      history,
      selectAnalysis,
      hovered,
      setHovered,
      isolated,
      toggleIsolate,
      focus,
      viewMode,
      setViewMode,
      stage,
      setStage,
      opacity,
      setOpacity,
      contour,
      setContour,
      compare,
      setCompare,
      scanKey,
      loading,
      diet,
      setDietId,
      rangeDays,
      setRangeDays,
      health,
      refreshHealth,
      uploadFile,
      openFilePicker,
      exportData,
      setPaletteOpen,
    }),
    [
      analysis,
      history,
      selectAnalysis,
      hovered,
      isolated,
      toggleIsolate,
      focus,
      viewMode,
      setViewMode,
      stage,
      setStage,
      opacity,
      contour,
      compare,
      scanKey,
      loading,
      diet,
      rangeDays,
      health,
      refreshHealth,
      uploadFile,
      openFilePicker,
      exportData,
    ],
  );

  return (
    <DashContext.Provider value={value}>
      <div className="dot-matrix" />
      <div className="relative z-10 min-h-screen flex flex-col">
        <TopBar />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadFile(f);
            e.target.value = "";
          }}
        />

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
          {notice && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 text-[12px] text-amber-200 flex items-center justify-between gap-3">
              <span>{notice}</span>
              <button onClick={() => setNotice(null)} className="text-amber-300 hover:text-white text-[11px] underline">
                Tutup
              </button>
            </div>
          )}

          {/* Baris 1: 42% Kiri | 58% Kanan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 flex flex-col">
              <CompositionCard />
            </div>
            <div className="lg:col-span-7 flex flex-col">
              <KpiCard />
            </div>
          </div>

          {/* Baris 2: 42% Kiri | 58% Kanan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 flex flex-col">
              <ViewportCard />
            </div>
            <div className="lg:col-span-7 flex flex-col">
              <MacroTrendCard />
            </div>
          </div>

          {/* Baris 3: 50% Kiri | 50% Kanan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 flex flex-col">
              <WeeklyHeatmapCard />
            </div>
            <div className="lg:col-span-6 flex flex-col">
              <MicroTelemetryCard />
            </div>
          </div>
        </main>

        <FooterBar />
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <DropzoneOverlay active={dragging} />
      </div>
    </DashContext.Provider>
  );
}
