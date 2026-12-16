/**
 * Sistem ikon kustom FoodSeg — gaya duotone / technical line-art.
 * viewBox 0 0 24 24, strokeWidth 1.75, ujung & sambungan membulat.
 */
import type { SVGProps } from "react";
import type { Category } from "@/lib/types";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 18, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* --------------------------- 1. Logo merek --------------------------- */
export function FoodSegLogoIcon({ size = 28, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...rest}>
      <defs>
        <linearGradient id="fsg-g" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.55" stopColor="#10B981" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      {/* mangkuk */}
      <path d="M3 11.5h18a9 9 0 0 1-18 0Z" fill="url(#fsg-g)" fillOpacity="0.16" stroke="url(#fsg-g)" strokeWidth="1.75" strokeLinejoin="round" />
      {/* mesh segmentasi poligonal */}
      <path d="M7.5 11.5 10 16.2l4-1.2 2.6-3.5M10 16.2 12 20.4M14 15l2.2 4" stroke="url(#fsg-g)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
      {/* uap / node AI di atas */}
      <path d="M8 8.2 12 4.5l4 3.7" stroke="url(#fsg-g)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="4.5" r="1.6" fill="#0B0B0E" stroke="#38BDF8" strokeWidth="1.3" />
      <circle cx="8" cy="8.2" r="1.2" fill="#10B981" />
      <circle cx="16" cy="8.2" r="1.2" fill="#8B5CF6" />
      <circle cx="10" cy="16.2" r="1.05" fill="#E4E4E7" />
      <circle cx="14" cy="15" r="1.05" fill="#E4E4E7" />
    </svg>
  );
}

/* ---------------------- 2. Mode visualisasi viewport ---------------------- */
export function MaskOverlayIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 3 21 7.5 12 12 3 7.5 12 3Z" fill="currentColor" fillOpacity="0.14" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" opacity="0.55" />
      <path d="m8 5.5 4.5 4.5M10.5 4.3l4.8 4.7M6 7l3.5 3.4" strokeWidth="1.1" opacity="0.7" />
    </Base>
  );
}

export function ThermalHeatmapIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 2.8c5.2 0 9.2 3.8 9.2 9 0 5.4-4.3 9.4-9.4 9.4C6.6 21.2 2.8 17.3 2.8 12 2.8 6.8 6.8 2.8 12 2.8Z" opacity="0.4" />
      <path d="M12.2 6.2c3.3 0 5.8 2.5 5.7 5.8-.1 3.2-2.7 5.6-5.9 5.6-3.3 0-5.8-2.6-5.7-5.8.1-3.2 2.6-5.6 5.9-5.6Z" opacity="0.7" />
      <path d="M12 9.3c1.6 0 2.8 1.2 2.8 2.7 0 1.6-1.3 2.8-2.8 2.8S9.2 13.6 9.2 12c0-1.5 1.3-2.7 2.8-2.7Z" fill="currentColor" fillOpacity="0.25" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" />
    </Base>
  );
}

export function VectorContourIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M5 8.5 10 4l8 3 2 7-5.5 6L6 18 4 13Z" fill="currentColor" fillOpacity="0.1" strokeDasharray="0" />
      {[
        [5, 8.5],
        [10, 4],
        [18, 7],
        [20, 14],
        [14.5, 20],
        [6, 18],
        [4, 13],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 1.3} y={y - 1.3} width="2.6" height="2.6" rx="0.5" fill="#0B0B0E" strokeWidth="1.3" />
      ))}
    </Base>
  );
}

export function SplitCompareIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 4h9v16H5.5A2.5 2.5 0 0 1 3 17.5v-11A2.5 2.5 0 0 1 5.5 4Z" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <path d="M12 2.5v19" />
      <path d="m9 12-2-1.8M9 12l-2 1.8M15 12l2-1.8M15 12l2 1.8" strokeWidth="1.4" />
    </Base>
  );
}

export function FeatureXRayIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3" y="3" width="18" height="18" rx="3" opacity="0.5" />
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" fillOpacity="0.14" />
      <path d="M3 9h3.5M3 15h3.5M17.5 9H21M17.5 15H21M9 3v3.5M15 3v3.5M9 17.5V21M15 17.5V21" strokeWidth="1.3" />
      <circle cx="12" cy="12" r="2" />
    </Base>
  );
}

export function MaskOnlyIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5Z" />
      <path d="M7.5 15.5c1-3.5 3-5.5 5.5-5.5 2 0 3.3 1.3 3.5 3.2" fill="currentColor" fillOpacity="0.2" />
      <circle cx="9" cy="8.5" r="1.4" fill="currentColor" fillOpacity="0.5" stroke="none" />
    </Base>
  );
}

export function PhotoIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="m3.5 16.5 5-5 4 4 2.5-2.5 5.5 5" fill="currentColor" fillOpacity="0.12" />
      <circle cx="15.5" cy="9" r="1.6" />
    </Base>
  );
}

/* ---------------------- 3. Kategori nutrisi & biometrik ---------------------- */
export function CarbsGrainIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 21V8" />
      {[
        [8, 0],
        [12, 1],
        [16, 2],
      ].map(([y, i]) => (
        <g key={i}>
          <path d={`M12 ${y}c-2.6-.2-4.2-1.7-4.4-4.2 2.6.1 4.2 1.6 4.4 4.2Z`} fill="currentColor" fillOpacity="0.2" />
          <path d={`M12 ${y}c2.6-.2 4.2-1.7 4.4-4.2-2.6.1-4.2 1.6-4.4 4.2Z`} fill="currentColor" fillOpacity="0.2" />
        </g>
      ))}
      <path d="M12 6.2c-1-.8-1.4-1.9-1.2-3.4 1.4.4 2 1.4 1.2 3.4Z" fill="currentColor" fillOpacity="0.35" />
    </Base>
  );
}

export function ProteinHexIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M9 4.5 13 6.8v4.6L9 13.7 5 11.4V6.8Z" fill="currentColor" fillOpacity="0.16" />
      <path d="m15 10.3 4 2.3v4.6l-4 2.3-4-2.3v-4.6" />
      <path d="M13 11.4 15 10.3" />
      <circle cx="9" cy="4.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="19" cy="17.2" r="1.2" fill="currentColor" stroke="none" />
      <path d="M5 11.4 3 12.6M9 13.7v2.3" strokeWidth="1.3" opacity="0.6" />
    </Base>
  );
}

export function LipidDropIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 3c3.5 4.2 6 7.4 6 10.6A6 6 0 0 1 6 13.6C6 10.4 8.5 7.2 12 3Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M9.4 13.8a2.8 2.8 0 0 0 2.4 3" strokeWidth="1.4" />
      <path d="m14.6 9.2 1.1 1.1M15 7.4l.6-.6" strokeWidth="1.3" opacity="0.7" />
    </Base>
  );
}

export function FiberLeafIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M5 19c0-8 4.8-13.5 14-14 .4 9.3-5.2 14-14 14Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M5 19 16 8" />
      <path d="M9 15v-3.2M9 15h3.2M12 12V9.4M12 12h2.7" strokeWidth="1.3" />
    </Base>
  );
}

export function SauceVialIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M9 3h6M10 3v4.5L5.8 15a4.5 4.5 0 0 0 4 6.5h4.4a4.5 4.5 0 0 0 4-6.5L14 7.5V3" />
      <path d="M7.2 14h9.6l1.4 2.8a3 3 0 0 1-2.7 4.2H8.5a3 3 0 0 1-2.7-4.2Z" fill="currentColor" fillOpacity="0.2" stroke="none" />
      <circle cx="11" cy="17" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="13.6" cy="15.6" r="0.6" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function CategoryIcon({ category, ...p }: IconProps & { category: Category }) {
  switch (category) {
    case "carbs":
      return <CarbsGrainIcon {...p} />;
    case "protein":
      return <ProteinHexIcon {...p} />;
    case "fat":
      return <LipidDropIcon {...p} />;
    case "fiber":
      return <FiberLeafIcon {...p} />;
    default:
      return <SauceVialIcon {...p} />;
  }
}

/* ---------------------- 4. Telemetri arsitektur SegFormer ---------------------- */
export function NeuralStageIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="2.5" y="5" width="3.2" height="14" rx="1" fill="currentColor" fillOpacity="0.12" />
      <rect x="8" y="7" width="3" height="10" rx="1" fill="currentColor" fillOpacity="0.18" />
      <rect x="13.3" y="8.5" width="2.8" height="7" rx="0.9" fill="currentColor" fillOpacity="0.26" />
      <rect x="18.4" y="10" width="2.6" height="4" rx="0.8" fill="currentColor" fillOpacity="0.4" />
      <path d="M5.7 12H8M11 12h2.3M16.1 12h2.3" strokeWidth="1.3" />
      <path d="m7.2 11 .8 1-.8 1M12.5 11l.8 1-.8 1M17.6 11l.8 1-.8 1" strokeWidth="1.1" />
    </Base>
  );
}

export function GpuPulseIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor" fillOpacity="0.1" />
      <path d="M9 2.5V5M15 2.5V5M9 19v2.5M15 19v2.5M2.5 9H5M2.5 15H5M19 9h2.5M19 15h2.5" strokeWidth="1.4" />
      <path d="M7.5 12.5h2l1.2-3 2 6 1.3-3h2.5" strokeWidth="1.5" />
    </Base>
  );
}

/* ------------------------------ Utilitas UI ------------------------------ */
export function SearchIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </Base>
  );
}
export function UploadIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 14.5v3A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-3" />
    </Base>
  );
}
export function ArrowUpIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </Base>
  );
}
export function ArrowDownIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </Base>
  );
}
export function PlusIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 5v14M5 12h14" />
    </Base>
  );
}
export function MinusIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M5 12h14" />
    </Base>
  );
}
export function ResetIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6" />
      <path d="M4 4v4.6h4.6" />
    </Base>
  );
}
export function LockIcon(p: IconProps) {
  return (
    <Base {...p}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor" fillOpacity="0.15" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </Base>
  );
}
export function DownloadIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
      <path d="M4 19.5h16" />
    </Base>
  );
}
export function SparkIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M12 3.5 13.8 9l5.7 1.5-5.7 1.7L12 18l-1.8-5.8-5.7-1.7L10.2 9Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M19 16.5v3M17.5 18h3" strokeWidth="1.4" />
    </Base>
  );
}
export function TargetIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.14" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </Base>
  );
}
export function ClockIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Base>
  );
}
export function HistoryIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6" />
      <path d="M4 4v4.6h4.6M12 8v4.2l2.8 1.6" />
    </Base>
  );
}
export function CommandIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9Zm0 0h6m-6 0v6m6-6V6.5A2.5 2.5 0 1 1 17.5 9H15Zm0 0v6m0 0h-6m6 0v2.5a2.5 2.5 0 1 0 2.5-2.5H15Zm-6 0v2.5A2.5 2.5 0 1 1 6.5 15H9Z" />
    </Base>
  );
}
export function CrosshairIcon(p: IconProps) {
  return (
    <Base {...p}>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5" />
    </Base>
  );
}
export function CloseIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Base>
  );
}
export function ChevronRightIcon(p: IconProps) {
  return (
    <Base {...p}>
      <path d="m9 6 6 6-6 6" />
    </Base>
  );
}
