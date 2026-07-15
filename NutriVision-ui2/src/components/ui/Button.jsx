const Button = ({
  children,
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
        bg-copperwood
        px-6
        py-3
        font-semibold
        text-cornsilk
        transition-all
        duration-300
        hover:bg-olive-leaf
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;