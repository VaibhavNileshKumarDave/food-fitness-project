import { useState, useEffect } from "react";
import { Flag, MessageSquare, AlertCircle } from "lucide-react";

/**
 * Reusable context menu state (right-click / long-press).
 * Kept separate from the component so react-refresh stays happy.
 *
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
