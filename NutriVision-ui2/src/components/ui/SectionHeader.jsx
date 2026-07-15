const SectionHeader = ({ subtitle }) => {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="mx-auto mt-5 max-w-2xl text-gray-600 leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
};

export default SectionHeader;