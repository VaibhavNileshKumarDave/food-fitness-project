import {
  Cookie,
  GlassWater,
  CookingPot,
} from "lucide-react";

// Each slide's tone follows its health score, mirroring the app-wide
// good / warn / bad traffic-light language.
const slides = [
  {
    id: 1,
    name: "Chocolate",
    icon: Cookie,
    score: 42,
    good: "Nothing",
    warning: "High Sugar",
    harmful: "Palm Oil",
    color: "from-warn/15 to-copperwood/10",
    iconBg: "bg-warn/15",
    iconColor: "text-warn",
  },
  {
    id: 2,
    name: "Fresh Milk",
    icon: GlassWater,
    score: 95,
    good: "Rich Protein",
    warning: "Contains Lactose",
    harmful: "None",
    color: "from-good/15 to-olive-leaf/10",
    iconBg: "bg-good/15",
    iconColor: "text-good",
  },
  {
    id: 3,
    name: "Potato Chips",
    icon: CookingPot,
    score: 38,
    good: "Fiber",
    warning: "High Sodium",
    harmful: "MSG",
    color: "from-bad/15 to-copperwood/10",
    iconBg: "bg-bad/15",
    iconColor: "text-bad",
  },
];

export default slides;
