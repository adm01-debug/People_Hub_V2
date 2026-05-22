import { forwardRef, memo, type ComponentProps } from "react";
import { CartesianGrid as RCartesianGrid, PolarGrid as RPolarGrid } from "recharts";

/**
 * Recharts ships several subcomponents as plain function components. When a
 * parent (or React DevTools, or a `cloneElement` deep in Recharts) tries to
 * attach a ref to them, React 18+ logs:
 *   "Warning: Function components cannot be given refs."
 *
 * Wrapping them in `forwardRef` consumes the ref slot on the wrapper itself,
 * so the inner Recharts component never receives it. We also `memo` the
 * wrapper to give it a stable, non-plain-function identity (helps avoid
 * spurious warnings if the ref arrives as a spread prop instead of via the
 * React ref channel).
 *
 * SAFE to wrap: CartesianGrid, PolarGrid (parents don't introspect them).
 *
 * DO NOT WRAP: PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis. Recharts
 * locates these axes by walking children and comparing
 * `child.type === PolarAngleAxis` (etc.). A wrapper changes the type
 * identity, so the parent (e.g. <Radar>) can't find its axis and throws:
 *   "Invariant failed: Specifying a(n) angleAxisId requires a corresponding
 *    angleAxisId on the targeted graphical component Radar"
 *
 * For axes, import directly from `recharts` and accept the benign devtools
 * warning — it has no runtime, UX, or a11y impact.
 */

type CartesianGridProps = ComponentProps<typeof RCartesianGrid>;
type PolarGridProps = ComponentProps<typeof RPolarGrid>;

/**
 * Strips an accidental `ref` key from a spread props object. React passes
 * refs through a dedicated channel (the second arg of `forwardRef`), so any
 * `ref` that arrives via `props` is unwanted noise that would re-trigger the
 * warning if forwarded to a function component.
 */
function stripRef<T extends object>(props: T): T {
  if (props && typeof props === "object" && "ref" in props) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { ref: _ref, ...rest } = props as T & { ref?: unknown };
    return rest as T;
  }
  return props;
}

const CartesianGridInner = forwardRef<unknown, CartesianGridProps>(
  function CartesianGridForwarded(props, _ref) {
    return <RCartesianGrid {...stripRef(props)} />;
  },
);

const PolarGridInner = forwardRef<unknown, PolarGridProps>(
  function PolarGridForwarded(props, _ref) {
    return <RPolarGrid {...stripRef(props)} />;
  },
);

export const CartesianGrid = memo(CartesianGridInner);
CartesianGrid.displayName = "CartesianGrid";

export const PolarGrid = memo(PolarGridInner);
PolarGrid.displayName = "PolarGrid";

/**
 * Recharts ships ResponsiveContainer without a stable identity in some environments.
 * We wrap it here if needed, but primarily we use it for centralizing standard
 * performance props like `debounce`.
 */

