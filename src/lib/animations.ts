// Framer Motion shared animations for page transitions

export const pageVariants = {
  initial: { opacity: 0, x: -10 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 10 },
};

export const pageTransition = {
  duration: 0.3,
  ease: "easeInOut",
};
