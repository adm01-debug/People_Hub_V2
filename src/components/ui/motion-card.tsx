import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface MotionCardProps extends HTMLMotionProps<"div"> {
  index?: number;
  hoverLift?: boolean;
}

/**
 * Reusable motion wrapper used across cards and KPI tiles.
 * Honors prefers-reduced-motion via MotionConfig in App.tsx.
 */
export const MotionCard = forwardRef<HTMLDivElement, MotionCardProps>(
  ({ className, index = 0, hoverLift = true, children, ...rest }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.32), ease: "easeOut" }}
        whileHover={hoverLift ? { y: -2 } : undefined}
        className={cn(className)}
        {...rest}
      >
        {children}
      </motion.div>
    );
  },
);

MotionCard.displayName = "MotionCard";
