"use client";

import { DownloadIcon, GpuPulseIcon } from "@/components/icons";
import { useDash } from "./store";

export function FooterBar() {
  const { health, exportData } = useDash();

  return (
    <footer className="mt-8 border-t border-[#1F1F24] bg-[#0B0B0E]/90 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-[11.5px]">
        <div className="flex flex-wrap items-center gap-3 text-zinc-400">
          <span className="inline-flex items-center gap-2 text-zinc-200 font-medium">
            <span className={`live-dot ${health.online ? "" : "amber"}`} />
            {health.online ? "Mesin Inferensi Siap" : "Mode Simulasi Lokal"}
          </span>
          <span className="text-zinc-700">|</span>
          <span className="inline-flex items-center gap-1.5 num text-[11px] text-zinc-400">
            <GpuPulseIcon size={13} className="text-sky-400" />
            {health.online ? `${health.device_name} · PyTorch ${health.torch_version}` : "FastAPI offline (localhost:8000)"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-500 text-[11px] mr-1">Ekspor:</span>
          {(
            [
              { id: "json", label: "JSON" },
              { id: "csv", label: "CSV" },
              { id: "pdf", label: "Laporan PDF" },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              onClick={() => exportData(b.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#141417] border border-[#242429] hover:border-white/20 text-zinc-300 hover:text-zinc-100 text-[11px] transition-colors cursor-pointer"
            >
              <DownloadIcon size={12} />
              {b.label}
            </button>
          ))}
          <span className="text-zinc-700 mx-1">|</span>
          <span className="num text-[10.5px] text-zinc-500">FoodSeg Vision v2.0</span>
        </div>
      </div>
    </footer>
  );
}
