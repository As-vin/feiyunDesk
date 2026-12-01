import { motion } from "framer-motion";

interface CardProps {
  hover?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  children?: React.ReactNode;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

export function Card({
  hover = false,
  padding = "md",
  children,
  className = "",
  onClick,
}: CardProps) {
  const paddingClasses = {
    none: "",
    sm: "p-3",
    md: "p-4",
    lg: "p-6",
  };

  return (
    <motion.div
      whileHover={
        hover ? { y: -2, transition: { duration: 0.2 } } : undefined
      }
      className={`rounded-style border border-border-subtle bg-surface-solid shadow-sm ${paddingClasses[padding]} ${className}`}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}
