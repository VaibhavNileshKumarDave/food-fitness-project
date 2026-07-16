const categories = [
  "All",
  "Snacks",
  "Drinks",
  "Dairy",
  "Bakery",
];

const CategoryFilter = ({
  selected,
  setSelected,
}) => {
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-3">

      {categories.map((category) => (

        <button
          key={category}
          onClick={() => setSelected(category)}
          className={`rounded-full px-5 py-2 transition-all duration-300 ${
            selected === category
              ? "bg-olive-leaf text-cornsilk"
              : "bg-pearl-beige hover:bg-sunlit-clay"
          }`}
        >
          {category}
        </button>

      ))}

    </div>
  );
};

export default CategoryFilter;