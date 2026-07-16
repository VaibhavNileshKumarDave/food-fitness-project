import { Search } from "lucide-react";

const SearchBar = ({ search, setSearch }) => {
  return (
    <div className="relative mx-auto mt-10 max-w-2xl">

      <Search
        size={20}
        className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"
      />

      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-full border border-pearl-beige bg-cornsilk py-4 pl-14 pr-5 outline-none transition-all duration-300 focus:border-olive-leaf"
      />

    </div>
  );
};

export default SearchBar;