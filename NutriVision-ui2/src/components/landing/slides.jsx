import {
  Cookie,
  GlassWater,
  CookingPot,
} from "lucide-react";

const slides = [
  {
    id: 1,
    name: "Chocolate",
    icon: Cookie,
    score: 42,
    good: "Nothing",
    warning: "High Sugar",
    harmful: "Palm Oil",
    color: "from-amber-600/20 to-amber-800/10",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
  },
  {
    id: 2,
    name: "Fresh Milk",
    icon: GlassWater,
    score: 95,
    good: "Rich Protein",
    warning: "Contains Lactose",
    harmful: "None",
    color: "from-blue-400/20 to-blue-600/10",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-500",
  },
  {
    id: 3,
    name: "Potato Chips",
    icon: CookingPot,
    score: 38,
    good: "Fiber",
    warning: "High Sodium",
    harmful: "MSG",
    color: "from-orange-400/20 to-orange-600/10",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-500",
  },
];

export default slides;
