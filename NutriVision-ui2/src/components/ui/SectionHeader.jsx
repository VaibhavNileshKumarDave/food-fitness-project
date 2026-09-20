const SectionHeader = ({ title, subtitle, align = "center", className = "" }) => {
  const alignClass =
    align === "left" ? "text-left mx-0" : "text-center mx-auto";

  return (
    <div className={`max-w-3xl ${alignClass} ${className}`}>
      {title && (
        <h2 className="text-black-forest">{title}</h2>
      )}
      {subtitle && (
        <p className="mt-4 max-w-2xl text-muted leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default SectionHeader;
