"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronRightIcon,
  DownloadIcon,
  FeatureXRayIcon,
  HistoryIcon,
  MaskOverlayIcon,
  SearchIcon,
  TargetIcon,
  ThermalHeatmapIcon,
  UploadIcon,
} from "@/components/icons";
import { DIET_PRESETS } from "@/lib/foodData";
import { useDash } from "./store";

interface ActionItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    history,
    selectAnalysis,
    setViewMode,
    setStage,
    setDietId,
    exportData,
    openFilePicker,
  } = useDash();

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);

  const actions = useMemo<ActionItem[]>(() => {
    const list: ActionItem[] = [
      {
        id: "upload",
        group: "Aksi Cepat",
        label: "Unggah Foto Makanan Baru",
        hint: "PNG / JPG",
        icon: <UploadIcon size={14} />,
        run: () => openFilePicker(),
      },
      {
        id: "mode-overlay",
        group: "Mode Visualisasi",
        label: "Mode Overlay Mask",
        hint: "Foto + masker kategori",
        icon: <MaskOverlayIcon size={14} />,
        run: () => setViewMode("overlay"),
      },
      {
        id: "mode-heatmap",
        group: "Mode Visualisasi",
        label: "Mode Confidence Heatmap",
        hint: "Probabilitas softmax",
        icon: <ThermalHeatmapIcon size={14} />,
        run: () => setViewMode("heatmap"),
      },
      ...[0, 1, 2, 3].map((st) => ({
        id: `mode-xray-${st}`,
        group: "Mode Visualisasi",
        label: `Feature Map X-Ray · Stage ${st}`,
        hint: `Aktivasi MiT-B0 Stage ${st}`,
        icon: <FeatureXRayIcon size={14} />,
        run: () => {
          setViewMode("xray");
          setStage(st);
        },
      })),
      ...history.map((h) => ({
        id: `sample-${h.id}`,
        group: "Sampel Riwayat",
        label: h.fileName,
        hint: `${h.classes.length} objek`,
        icon: <HistoryIcon size={14} />,
        run: () => selectAnalysis(h.id),
      })),
      ...DIET_PRESETS.map((d) => ({
        id: `diet-${d.id}`,
        group: "Preset Target Diet",
        label: d.name,
        hint: `Protein ${d.protein} g`,
        icon: <TargetIcon size={14} />,
        run: () => setDietId(d.id),
      })),
      {
        id: "exp-json",
        group: "Ekspor Laporan",
        label: "Ekspor Data Analisis (JSON)",
        icon: <DownloadIcon size={14} />,
        run: () => exportData("json"),
      },
      {
        id: "exp-csv",
        group: "Ekspor Laporan",
        label: "Ekspor Tabel Nutrisi (CSV)",
        icon: <DownloadIcon size={14} />,
        run: () => exportData("csv"),
      },
      {
        id: "exp-pdf",
        group: "Ekspor Laporan",
        label: "Cetak / Simpan Laporan PDF",
        icon: <DownloadIcon size={14} />,
        run: () => exportData("pdf"),
      },
    ];
    return list;
  }, [history, selectAnalysis, setViewMode, setStage, setDietId, exportData, openFilePicker]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q) || a.hint?.toLowerCase().includes(q),
    );
  }, [actions, query]);

  useEffect(() => {
    setSelected(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => (filtered.length ? (s + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => (filtered.length ? (s - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[selected]) {
        e.preventDefault();
        filtered[selected].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, selected, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4 no-print"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="glass rounded-2xl w-full max-w-[540px] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
              <SearchIcon size={16} className="text-zinc-400 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ketik perintah, sampel, mode tampilan, atau target diet…"
                className="flex-1 bg-transparent text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <kbd className="kbd">ESC</kbd>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-zinc-500">Tidak ada perintah yang cocok.</div>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.id}
                    onMouseEnter={() => setSelected(idx)}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      selected === idx ? "bg-sky-500/15 text-zinc-50" : "text-zinc-300 hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span className="text-zinc-400">{item.icon}</span>
                      <span className="text-[12.5px] truncate">{item.label}</span>
                      <span className="text-[10px] text-zinc-500">{item.group}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      {item.hint && <span className="num text-[10.5px] text-zinc-500">{item.hint}</span>}
                      <ChevronRightIcon size={13} className="text-zinc-500" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
