import { forwardRef } from "react";
import {
  CartesianGrid as RCartesianGrid,
  PolarGrid as RPolarGrid,
  PolarRadiusAxis as RPolarRadiusAxis,
  PolarAngleAxis as RPolarAngleAxis,
} from "recharts";

/**
 * Recharts ships several subcomponents (CartesianGrid, PolarGrid, PolarAngleAxis,
 * PolarRadiusAxis) as plain function components. When React 18+ tries to forward
 * refs to them internally, it logs:
 *   "Function components cannot be given refs."
 *
 * These subcomponents do NOT use refs themselves, so wrapping them in
 * `forwardRef` and discarding the ref silences the warning without any
 * behavioral or visual change.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const CartesianGrid = forwardRef<any, any>((props, _ref) => <RCartesianGrid {...props} />);
CartesianGrid.displayName = "CartesianGrid";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PolarGrid = forwardRef<any, any>((props, _ref) => <RPolarGrid {...props} />);
PolarGrid.displayName = "PolarGrid";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PolarRadiusAxis = forwardRef<any, any>((props, _ref) => <RPolarRadiusAxis {...props} />);
PolarRadiusAxis.displayName = "PolarRadiusAxis";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PolarAngleAxis = forwardRef<any, any>((props, _ref) => <RPolarAngleAxis {...props} />);
PolarAngleAxis.displayName = "PolarAngleAxis";
