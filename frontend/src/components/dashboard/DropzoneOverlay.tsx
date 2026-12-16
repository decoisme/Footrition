"use client";

import { AnimatePresence, motion } from "framer-motion";
import { UploadIcon } from "@/components/icons";

export function DropzoneOverlay({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#09090B]/85 backdrop-blur-md grid place-items-center p-6 pointer-events-none"
        >
          <div className="glass rounded-2xl border-2 border-dashed border-sky-400/60 px-12 py-10 text-center max-w-md">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-400/30 grid place-items-center text-sky-300 mb-4">
              <UploadIcon size={26} />
            </div>
            <h3 className="text-[17px] font-semibold text-zinc-100">Lepaskan Foto Makanan di Sini</h3>
            <p className="text-[12.5px] text-zinc-400 mt-1.5">
              Gambar akan langsung dipindai oleh pipeline SegFormer MiT-B0 untuk segmentasi dan estimasi nutrisi.
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
