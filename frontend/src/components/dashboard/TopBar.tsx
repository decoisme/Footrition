"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  FoodSegLogoIcon,
  GpuPulseIcon,
  HistoryIcon,
  SearchIcon,
  UploadIcon,
} from "@/components/icons";
import { fmt } from "@/lib/analysis";
import { getApiUrl, setApiUrl } from "@/lib/api";
import { DIET_PRESETS } from "@/lib/foodData";
import { useDash } from "./store";

export function TopBar() {
  const {
    analysis: a,
    history,
    selectAnalysis,
    diet,
    setDietId,
    rangeDays,
    setRangeDays,
    health,
    refreshHealth,
    openFilePicker,
    setPaletteOpen,
    loading,
  } = useDash();

  const [popOpen, setPopOpen] = useState(false);
  const [apiInput, setApiInput] = useState("");

  useEffect(() => {
    if (popOpen) setApiInput(getApiUrl());
  }, [popOpen]);

  const totalLatency = a ? a.timing.preprocess + a.timing.inference + a.timing.postprocess : 0;

  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-xl border-b border-[#1F1F24] no-print">
      {/* Baris 1: Header utama */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Kiri: Logo + judul + sub-label */}
        <div className="flex items-center gap-3 min-w-0">
          <FoodSegLogoIcon size={30} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[14.5px] font-semibold tracking-tight text-zinc-100 truncate">
                FoodSeg Vision
              </span>
              <span className="hidden sm:inline-block num text-[10px] px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-300">
                model_foodseg
              </span>
            </div>
            <p className="text-[10.5px] text-zinc-500 truncate">
              SegFormer MiT-B0 · Segmentasi 104 Kelas FoodSeg103
            </p>
          </div>
        </div>

        {/* Tengah: Tombol Command Palette */}
        <button
          onClick={() => setPaletteOpen(true)}
          className="hidden md:flex items-center justify-between gap-3 w-[320px] lg:w-[380px] px-3 py-1.5 rounded-xl bg-[#141417] border border-[#242429] hover:border-white/20 text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-[12px]">
            <SearchIcon size={14} />
            Cari perintah, sampel, atau mode tampilan…
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="kbd">Ctrl</kbd>
            <kbd className="kbd">K</kbd>
          </span>
        </button>

        {/* Kanan: Lencana status model interaktif */}
        <div className="relative">
          <button
            onClick={() => setPopOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141417] border border-[#242429] hover:border-white/20 transition-colors text-[11.5px]"
          >
            <span className={`live-dot ${health.online ? "" : "amber"}`} />
            <span className="text-zinc-200 font-medium hidden sm:inline">
              {health.online ? "SegFormer Aktif" : "Mode Simulasi"}
            </span>
            <span className="num text-[10.5px] text-zinc-500">
              {health.online ? (health.device?.toUpperCase() ?? "CPU") : "DEMO"}
            </span>
          </button>

          <AnimatePresence>
            {popOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setPopOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-[290px] glass rounded-xl p-4 z-50 text-[11.5px]"
                >
                  <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/10">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-100">
                      <GpuPulseIcon size={15} className="text-emerald-400" />
                      Perangkat Komputasi
                    </span>
                    <span
                      className={`num text-[10px] px-1.5 py-0.5 rounded ${
                        health.online ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {health.online ? "TERHUBUNG" : "OFFLINE"}
                    </span>
                  </div>
                  <div className="grid grid-cols-[105px_1fr] gap-y-1.5 text-[11px]">
                    <span className="text-zinc-500">Perangkat</span>
                    <span className="num text-zinc-200 text-right truncate">
                      {health.online ? health.device_name : "Simulasi Browser"}
                    </span>
                    <span className="text-zinc-500">Bobot Model</span>
                    <span className="num text-zinc-200 text-right">{health.model_file ?? "model_foodseg.pth"}</span>
                    <span className="text-zinc-500">PyTorch</span>
                    <span className="num text-zinc-200 text-right">{health.torch_version ?? "—"}</span>
                    <span className="text-zinc-500">Tensor Input</span>
                    <span className="num text-zinc-200 text-right">1×3×256×256</span>
                    {health.vram_gb && (
                      <>
                        <span className="text-zinc-500">VRAM</span>
                        <span className="num text-zinc-200 text-right">{health.vram_gb} GB</span>
                      </>
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-white/10">
                    <label className="block text-[10px] text-zinc-400 mb-1">URL Backend API</label>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setApiUrl(apiInput);
                        refreshHealth();
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        value={apiInput}
                        onChange={(e) => setApiInput(e.target.value)}
                        placeholder="http://127.0.0.1:8001"
                        className="num flex-1 min-w-0 bg-[#09090B] border border-white/10 rounded-lg px-2 py-1 text-[10.5px] text-zinc-100 focus:outline-none focus:border-sky-400"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 font-semibold text-[10.5px] shrink-0"
                      >
                        Simpan
                      </button>
                    </form>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Baris 2: Sub-header kontrol & zona unggah */}
      <div className="border-t border-[#1A1A1F] bg-[#0B0B0E]/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Kiri: Metadata sampel aktif */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-[12.5px] font-medium text-zinc-100 truncate max-w-[220px]">
              {a?.fileName ?? "Memuat sampel…"}
            </span>
            {a && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="num text-[10.5px] px-2 py-0.5 rounded-md bg-[#141417] border border-[#242429] text-zinc-400">
                  {a.origWidth}×{a.origHeight} px
                </span>
                <span className="num text-[10.5px] px-2 py-0.5 rounded-md bg-[#141417] border border-[#242429] text-emerald-300">
                  {a.classes.length} objek
                </span>
                <span className="num text-[10.5px] px-2 py-0.5 rounded-md bg-[#141417] border border-[#242429] text-sky-300">
                  {fmt.d1(totalLatency)} ms
                </span>
              </div>
            )}
          </div>

          {/* Kanan: Kontrol filter & tombol unggah */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Riwayat pemindaian */}
            <label className="inline-flex items-center gap-1.5 bg-[#141417] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11.5px] text-zinc-400">
              <HistoryIcon size={13} />
              <select
                value={a?.id ?? ""}
                onChange={(e) => selectAnalysis(e.target.value)}
                className="hud-select bg-transparent text-zinc-200 focus:outline-none text-[11.5px] max-w-[155px]"
                aria-label="Pilih riwayat pemindaian"
              >
                {history.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.fileName}
                  </option>
                ))}
              </select>
            </label>

            {/* Profil target diet */}
            <select
              value={diet.id}
              onChange={(e) => setDietId(e.target.value)}
              className="hud-select bg-[#141417] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11.5px] text-zinc-200 focus:outline-none hover:border-white/20"
              aria-label="Profil target diet"
            >
              {DIET_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Rentang waktu pembanding */}
            <select
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="hud-select bg-[#141417] border border-[#242429] rounded-lg px-2.5 py-1.5 text-[11.5px] text-zinc-200 focus:outline-none hover:border-white/20"
              aria-label="Rentang waktu pembanding"
            >
              <option value={7}>7 Hari Terakhir</option>
              <option value={14}>14 Hari Terakhir</option>
              <option value={30}>30 Hari Terakhir</option>
            </select>

            {/* Tombol unggah utama */}
            <button
              onClick={openFilePicker}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-zinc-950 font-semibold text-[12px] transition-colors cursor-pointer shadow-[0_0_16px_rgba(56,189,248,0.3)]"
            >
              <UploadIcon size={14} />
              {loading ? "Memindai…" : "Unggah Foto"}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
