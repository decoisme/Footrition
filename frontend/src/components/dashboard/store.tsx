"use client";

import { createContext, useContext } from "react";
import type { Analysis, DietPreset, HealthInfo, ViewMode } from "@/lib/types";

export type ExportFormat = "json" | "csv" | "pdf";

export interface DashState {
  analysis: Analysis | null;
  history: Analysis[];
  selectAnalysis: (id: string) => void;

  hovered: number | null;
  setHovered: (id: number | null) => void;
  isolated: number | null;
  toggleIsolate: (id: number) => void;
  /** kelas yang sedang disorot (isolasi diprioritaskan) */
  focus: number | null;

  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  stage: number;
  setStage: (s: number) => void;
  opacity: number;
  setOpacity: (v: number) => void;
  contour: boolean;
  setContour: (v: boolean) => void;
  compare: boolean;
  setCompare: (v: boolean) => void;

  scanKey: number;
  loading: boolean;

  diet: DietPreset;
  setDietId: (id: string) => void;
  rangeDays: number;
  setRangeDays: (d: number) => void;

  health: HealthInfo;
  refreshHealth: () => void;
  uploadFile: (f: File) => void;
  openFilePicker: () => void;
  exportData: (fmt: ExportFormat) => void;
  setPaletteOpen: (v: boolean) => void;
}

export const DashContext = createContext<DashState | null>(null);

export function useDash(): DashState {
  const ctx = useContext(DashContext);
  if (!ctx) throw new Error("useDash harus dipakai di dalam DashContext");
  return ctx;
}
