import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Portal component to render context menu at fixed position
 * @typedef {Object} ContextMenuPortalProps
 * @property {boolean} visible
 * @property {number} x
 * @property {number} y
 * @property {Array<{label: string, icon?: React.ReactNode, onClick: () => void, variant?: "default" | "destructive", disabled?: boolean}>} items
 * @property {() => void} onClose
 */
export function ContextMenuPortal({ visible, x, y, items, onClose }) {
  const menuRef = useRef(null);
  const [mount, setMount] = useState(false);

  useEffect(() => {
    const syncMount = async () => {
      if (visible) setMount(true);
      else {
        const timer = setTimeout(() => setMount(false), 150);
        return () => clearTimeout(timer);
      }
    };
    syncMount();
  }, [visible]);

  if (!mount) return null;

  // Keep menu in viewport
  const menuWidth = 220;
  const menuHeight = items.length * 40 + 16;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const adjustedX = Math.min(x, viewportWidth - menuWidth - 8);
  const adjustedY = Math.min(y, viewportHeight - menuHeight - 8);

  return (
    <AnimatePresence>
      <motion.div
        ref={menuRef}
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -8 }}
        transition={{ duration: 0.12, ease: "easeOut" }}
        className="fixed z-[100] pointer-events-auto"
        style={{ left: adjustedX, top: adjustedY }}
        role="menu"
      >
        <div className="rounded-xl bg-black-forest border border-white/10 shadow-2xl overflow-hidden p-1.5 min-w-[220px]">
          {items.map((item, index) => (
            <motion.button
              key={index}
              type="button"
              onClick={() => { item.onClick(); onClose(); }}
              disabled={item.disabled}
              whileTap={{ scale: 0.98 }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                item.variant === "destructive"
                  ? "text-bad/90 hover:bg-bad/10 hover:text-bad"
                  : "text-cornsilk/90 hover:bg-white/5 hover:text-cornsilk"
              } ${item.disabled ? "opacity-40 pointer-events-none" : ""}`}
              role="menuitem"
            >
              {item.icon}
              {item.label}
            </motion.button>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default ContextMenuPortal;
