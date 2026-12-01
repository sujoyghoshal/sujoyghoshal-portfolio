"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/brand/logo";

/** Brand loading screen — shown once per browser session, skipped for reduced motion. */
export function LoadingScreen({ name }: { name: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || sessionStorage.getItem("sg-loaded")) {
      setShow(false);
      return;
    }
    sessionStorage.setItem("sg-loaded", "1");
    const t = setTimeout(() => setShow(false), 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="loader"
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-bg"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
          aria-hidden
        >
          <div className="flex flex-col items-center gap-6">
            <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 0.7 }}>
              <LogoMark className="size-16 text-fg" />
            </motion.div>
            <div className="overflow-hidden">
              <motion.p
                className="font-display text-sm uppercase tracking-[0.35em] text-muted"
                initial={{ y: "110%" }}
                animate={{ y: 0 }}
                transition={{ delay: 0.25, duration: 0.7 }}
              >
                {name}
              </motion.p>
            </div>
            <div className="h-px w-40 overflow-hidden bg-border">
              <motion.div className="h-full bg-fg" initial={{ x: "-100%" }} animate={{ x: 0 }} transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1] }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
