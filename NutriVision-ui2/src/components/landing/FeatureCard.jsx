const FeatureCard = ({ icon: Icon, title, description }) => {
  return (
    <div className="rounded-4xl bg-cornsilk p-8 transition-all duration-300 hover:-translate-y-2">

      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-pearl-beige">

        <Icon
          size={30}
          className="text-olive-leaf"
        />

      </div>

      <h4>{title}</h4>

      <p className="mt-4 opacity-75">
        {description}
      </p>

    </div>
  );
};

export default FeatureCard;