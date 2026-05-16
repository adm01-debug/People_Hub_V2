// Framer Motion shared animations for page transitions

export const pageVariants = {
  initial: { opacity: 0, y: 8, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.99 },
};

export const pageTransition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
} as const;
