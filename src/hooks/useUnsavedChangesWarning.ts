import { useEffect } from "react";

/**
 * Hook to prevent accidental data loss when a form is dirty.
 * Handles the browser's beforeunload event.
 */
export function useUnsavedChangesWarning(isDirty: boolean, message = "Você possui alterações não salvas. Deseja realmente sair?") {
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = message;
        return message;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, message]);
}
