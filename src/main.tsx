import { createRoot } from "react-dom/client";
import { findMissingEnv, buildEnvErrorMessage } from "./lib/env.ts";
import "./index.css";

const root = document.getElementById("root")!;
const missing = findMissingEnv(import.meta.env);

if (missing.length > 0) {
  root.innerHTML = `<div role="alert" style="font-family: system-ui, sans-serif; max-width: 640px; margin: 48px auto; padding: 24px; border: 1px solid #f5c2c7; background: #fff5f5; color: #842029; border-radius: 8px;"><h1 style="font-size: 1.25rem; margin: 0 0 12px;">Configuracao incompleta</h1><p style="margin: 0;">${buildEnvErrorMessage(missing)}</p></div>`;
} else {
  void import("./App.tsx").then(({ default: App }) => {
    createRoot(root).render(<App />);
  });
}
