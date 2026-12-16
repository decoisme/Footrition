"use client";

import { animate, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { CategoryIcon } from "@/components/icons";
import type { Category } from "@/lib/types";

/** Angka count-up halus menggunakan framer-motion animate() */
export function CountUp({
  value,
  decimals = 0,
  duration = 0.9,
  className,
}: {
  value: number;
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(v),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, duration]);
  return (
    <span className={`num ${className ?? ""}`}>
      {display.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </span>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon,
  right,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="flex items-start gap-2.5 min-w-0">
        {icon && (
          <div className="mt-0.5 grid place-items-center w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.07] text-zinc-300 shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-[13.5px] font-semibold text-zinc-100 tracking-tight">{title}</h3>
          {subtitle && <p className="text-[11.5px] text-zinc-500 mt-0.5 leading-snug">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function ClassChip({ hex, category, size = 14 }: { hex: string; category: Category; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      <span className="w-2 h-2 rounded-full" style={{ background: hex, boxShadow: `0 0 6px ${hex}` }} />
      <span style={{ color: hex }}>
        <CategoryIcon category={category} size={size} />
      </span>
    </span>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  layoutId,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  layoutId: string;
}) {
  return (
    <div className="inline-flex p-0.5 rounded-lg bg-[#0E0E11] border border-[#1F1F24]">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={`relative px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
            value === o.value ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          {value === o.value && (
            <MotionPill layoutId={layoutId} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function MotionPill({ layoutId }: { layoutId: string }) {
  return (
    <motion.span
      layoutId={layoutId}
      className="absolute inset-0 rounded-md bg-white/[0.08] border border-white/10"
      transition={{ type: "spring", stiffness: 500, damping: 38 }}
    />
  );
}

export function Delta({ value, unit = "", invert = false }: { value: number; unit?: string; invert?: boolean }) {
  const up = value >= 0;
  const good = invert ? !up : up;
  return (
    <span
      className={`num inline-flex items-center gap-0.5 text-[11px] px-1.5 py-0.5 rounded-md ${
        good ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"
      }`}
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {up ? <path d="M12 19V5M6 11l6-6 6 6" /> : <path d="M12 5v14M6 13l6 6 6-6" />}
      </svg>
      {up ? "+" : "−"}
      {Math.abs(value).toLocaleString("id-ID", { maximumFractionDigits: 1 })}
      {unit}
    </span>
  );
}
