import { Star } from "lucide-react";

const HeroCard = ({ product, currentSlide }) => {
  return (
    <div className="flex justify-center">

      {/* Card */}

      <div className="w-full max-w-90 rounded-[32px] bg-cornsilk p-6 m-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl">

        {/* Product Image */}

        <div className="flex h-44 items-center justify-center overflow-hidden rounded-[24px] bg-vanilla-cream">

          <img
            src={product.image}
            alt={product.name}
            className="h-36 object-contain transition-transform duration-500 hover:scale-105"
          />

        </div>

        {/* Product Details */}

        <div className="mt-5">

          {/* Name */}

          <h3 className="text-4xl">
            {product.name}
          </h3>

        

          {/* Health Score */}

          <div className="mt-5 flex items-center justify-between">

            <p className="font-medium">
              Health Score
            </p>

            <span className="rounded-full bg-olive-leaf px-3 py-1.5 text-sm font-semibold text-cornsilk">

              {product.score}/100

            </span>

          </div>

          {/* Analysis */}

          <div className="mt-6 space-y-2">

            <p>✅ {product.good}</p>

            <p>⚠️ {product.warning}</p>

            <p>❌ {product.harmful}</p>

          </div>

          {/* Dots */}

          <div className="mt-6 flex justify-center gap-2">

            {[0, 1, 2].map((index) => (

              <div
                key={index}
                className={`rounded-full transition-all duration-300 ${
                  currentSlide === index
                    ? "h-2 w-6 bg-olive-leaf"
                    : "h-2 w-2 bg-pearl-beige"
                }`}
              />

            ))}

          </div>

        </div>

      </div>

    </div>
  );
};

export default HeroCard;