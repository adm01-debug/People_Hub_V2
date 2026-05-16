// Framer Motion shared animations for page transitions

export const pageVariants = {
  initial: { opacity: 0, x: 15, filter: "blur(4px)" },
  animate: { opacity: 1, x: 0, filter: "blur(0px)" },
  exit: { opacity: 0, x: -15, filter: "blur(4px)" },
};

export const pageTransition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
} as const;
