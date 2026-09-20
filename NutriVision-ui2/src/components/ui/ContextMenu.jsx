import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flag, MessageSquare, AlertCircle, Plus } from "lucide-react";

/**
 * Reusable context menu (right-click / long-press)
 * Usage:
 *   const { contextMenu, openContextMenu, closeContextMenu } = useContextMenu();
 *   <div onContextMenu={openContextMenu} onTouchStart={handleTouchStart} ...>
 *   {contextMenu.visible && <ContextMenuPortal {...contextMenu} />}
 */
export function useContextMenu() {
  const [contextMenu, setContextMenu] = useState({
    visible: false,
    x: 0,
    y: 0,
    items: [],
    data: null, // arbitrary data passed to items
  });

  const openContextMenu = (e, items, data) => {
    e.preventDefault();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    setContextMenu({ visible: true, x: clientX, y: clientY, items, data });
  };

  const closeContextMenu = () => setContextMenu((prev) => ({ ...prev, visible: false }));

  // Close on outside click / scroll / escape
  useEffect(() => {
    const handleClick = () => closeContextMenu();
    const handleScroll = () => closeContextMenu();
    const handleKeyDown = (e) => { if (e.key === "Escape") closeContextMenu(); };
    if (contextMenu.visible) {
      document.addEventListener("click", handleClick);
      document.addEventListener("scroll", handleScroll, { passive: true });
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("scroll", handleScroll);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu.visible]);

  return { contextMenu, openContextMenu, closeContextMenu };
}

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
    if (visible) setMount(true);
    else {
      const timer = setTimeout(() => setMount(false), 150);
      return () => clearTimeout(timer);
    }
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

/**
 * Ingredient-specific context menu items generator
 * @param {string} ingredient
 * @param {string} productId
 * @param {(ingredient: string, productId: string) => void} onRaiseComplaint
 * @param {(ingredient: string) => void} [onViewDetails]
 * @returns {Array<{label: string, icon: React.ReactNode, onClick: () => void, variant?: "default" | "destructive"}>}
 */
export function createIngredientMenuItems(
  ingredient,
  productId,
  onRaiseComplaint,
  onViewDetails
) {
  return [
    {
      label: `Report "${ingredient}"`,
      icon: <Flag size={16} className="text-bad" />,
      onClick: () => onRaiseComplaint(ingredient, productId),
      variant: "destructive",
    },
    {
      label: `Raise complaint about "${ingredient}"`,
      icon: <MessageSquare size={16} className="text-copperwood" />,
      onClick: () => onRaiseComplaint(ingredient, productId),
    },
    ...(onViewDetails
      ? [{
          label: "View ingredient details",
          icon: <AlertCircle size={16} className="text-olive-leaf" />,
          onClick: () => onViewDetails(ingredient),
        }]
      : []),
  ];
}