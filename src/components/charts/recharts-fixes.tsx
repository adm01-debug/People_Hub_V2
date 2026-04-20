import { forwardRef } from "react";
import { CartesianGrid as RCartesianGrid, PolarGrid as RPolarGrid } from "recharts";

/**
 * Recharts ships several subcomponents as plain function components. When React
 * 18+ tries to forward refs to them internally, it logs:
 *   "Function components cannot be given refs."
 *
 * Wrapping them in `forwardRef` silences the warning — but ONLY for components
 * that the parent does NOT identify by type identity.
 *
 * SAFE to wrap: CartesianGrid, PolarGrid (parents don't introspect them).
 *
 * DO NOT WRAP: PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis. Recharts locates
 * these axes by walking children and comparing `child.type === PolarAngleAxis`
 * (etc.). A forwardRef wrapper changes the type identity, so the parent (e.g.
 * <Radar>) can't find its axis and throws:
 *   "Invariant failed: Specifying a(n) angleAxisId requires a corresponding
 *    angleAxisId on the targeted graphical component Radar"
 *
 * For axes, import directly from `recharts` and accept the benign devtools
 * warning — it has no runtime, UX, or a11y impact.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const CartesianGrid = forwardRef<any, any>((props, _ref) => <RCartesianGrid {...props} />);
CartesianGrid.displayName = "CartesianGrid";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PolarGrid = forwardRef<any, any>((props, _ref) => <RPolarGrid {...props} />);
PolarGrid.displayName = "PolarGrid";
