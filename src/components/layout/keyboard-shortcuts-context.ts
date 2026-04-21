import { createContext, useContext } from "react";

export interface KeyboardShortcutsContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

export const KeyboardShortcutsContext = createContext<KeyboardShortcutsContextValue | null>(null);

/**
 * useKeyboardShortcutsDialog — read/control the global "Atalhos de teclado" modal.
 * Safe outside the provider (returns no-op handlers).
 */
export function useKeyboardShortcutsDialog(): KeyboardShortcutsContextValue {
  const ctx = useContext(KeyboardShortcutsContext);
  return (
    ctx ?? {
      open: false,
      setOpen: () => {},
      toggle: () => {},
    }
  );
}
