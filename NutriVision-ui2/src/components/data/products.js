import chips from "../../assets/images/chips.jpg";
import chocolate from "../../assets/images/dairy-milk.webp";
import milk from "../../assets/images/milk.jpg";

const products = [
  {
    id: 1,
    name: "Potato Chips",
    brand: "Lay's",
    category: "Snacks",
    score: 38,
    image: chips,
    good: "Fiber",
    warning: "High Sodium",
    harmful: "MSG",
  },

  {
    id: 2,
    name: "Dark Chocolate",
    brand: "Cadbury",
    category: "Snacks",
    score: 82,
    image: chocolate,
    good: "Natural Cocoa",
    warning: "Sugar",
    harmful: "Palm Oil",
  },

  {
    id: 3,
    name: "Milk",
    brand: "Amul",
    category: "Dairy",
    score: 91,
    image: milk,
    good: "Protein",
    warning: "Lactose",
    harmful: "None",
  },
];

export default products;