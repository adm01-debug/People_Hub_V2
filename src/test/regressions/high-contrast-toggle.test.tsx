import { describe, it, expect, beforeEach } from "vitest";
import { screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/auth";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { Configuracoes } from "@/pages/Configuracoes";

describe("regression: high contrast toggle persists to DOM and localStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("hc");
  });

  it("activates 'hc' class and stores 'true' under rh360-high-contrast", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Configuracoes />, { route: "/configuracoes" });

    const tab = await screen.findByRole("tab", { name: /acessibilidade/i });
    await user.click(tab);

    const toggle = await screen.findByRole("switch", {
      name: /alternar modo de alto contraste/i,
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.click(toggle);

    await waitFor(() => {
      expect(document.documentElement.classList.contains("hc")).toBe(true);
      expect(window.localStorage.getItem("rh360-high-contrast")).toBe("true");
      expect(toggle).toHaveAttribute("aria-checked", "true");
    });
  });

  it("toggles 'hc' class via global Alt+Shift+H shortcut", async () => {
    renderWithProviders(<Configuracoes />, { route: "/configuracoes" });

    expect(document.documentElement.classList.contains("hc")).toBe(false);

    fireEvent.keyDown(window, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    await waitFor(() => {
      expect(document.documentElement.classList.contains("hc")).toBe(true);
      expect(window.localStorage.getItem("rh360-high-contrast")).toBe("true");
    });

    fireEvent.keyDown(window, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    await waitFor(() => {
      expect(document.documentElement.classList.contains("hc")).toBe(false);
      expect(window.localStorage.getItem("rh360-high-contrast")).toBe("false");
    });
  });
});
