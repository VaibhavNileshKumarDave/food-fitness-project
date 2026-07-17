const variantStyles = {
  primary:
    "bg-copperwood text-cornsilk hover:bg-olive-leaf",
  secondary:
    "bg-transparent text-black-forest border-2 border-sunlit-clay/40 hover:border-copperwood hover:bg-sunlit-clay/10",
  ghost:
    "bg-transparent text-copperwood hover:bg-copperwood/10",
};

const Button = ({
  children,
  variant = "primary",
  className = "",
  ...props
}) => {
  return (
    <button
      className={`
        hover:scale-105
        hover:shadow-lg
        active:scale-95
        rounded-full
        px-6
        py-3
        font-semibold
        transition-all
        duration-300
        ${variantStyles[variant] || variantStyles.primary}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;