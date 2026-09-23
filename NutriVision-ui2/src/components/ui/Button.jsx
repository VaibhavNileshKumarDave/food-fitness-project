const variantStyles = {
  primary:
    "bg-copperwood text-cornsilk hover:bg-olive-leaf",
  secondary:
    "bg-white text-black-forest border-2 border-olive-leaf hover:bg-olive-leaf hover:text-white",
  ghost:
    "bg-transparent text-olive-leaf hover:bg-olive-leaf/10",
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