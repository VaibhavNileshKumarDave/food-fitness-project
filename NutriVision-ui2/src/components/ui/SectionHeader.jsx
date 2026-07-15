const SectionHeader = ({ title, subtitle }) => {
  return (
    <div className="mx-auto max-w-3xl text-center">

      <span className="text-sm font-semibold uppercase tracking-[0.25em] text-copperwood">
        {title}
      </span>

      <h2 className="mt-4">
        {title}
      </h2>

      <p className="mx-auto mt-5 max-w-2xl opacity-70">
        {subtitle}
      </p>

    </div>
  );
};

export default SectionHeader;