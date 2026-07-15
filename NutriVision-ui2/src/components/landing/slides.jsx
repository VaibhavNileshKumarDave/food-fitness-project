import chocolate from "../../assets/images/dairy-milk.webp";
import milk from "../../assets/images/milk.jpg";
import chips from "../../assets/images/chips.jpg";

const slides = [
  {
    id: 1,
    name: "Chocolate",
    image: chocolate,
    score: 42,
    rating: 3,
    good: "Nothing",
    warning: "High Sugar",
    harmful: "Palm Oil",
  },

  {
    id: 2,
    name: "Fresh Milk",
    image: milk,
    score: 95,
    rating: 5,
    good: "Rich Protein",
    warning: "Contains Lactose",
    harmful: "None",
  },

  {
    id: 3,
    name: "Potato Chips",
    image: chips,
    score: 38,
    rating: 2,
    good: "Fiber",
    warning: "High Sodium",
    harmful: "MSG",
  }
 ];

export default slides;