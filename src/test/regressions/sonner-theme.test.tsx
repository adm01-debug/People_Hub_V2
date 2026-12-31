import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { ThemeProvider } from "@/hooks/useTheme";
import { useTheme, type Theme } from "@/hooks/useThemeContext";
import { Toaster as Sonner } from "@/components/ui/sonner";

vi.mock("sonner", async () => {
  const actual = await vi.importActual<typeof import("sonner")>("sonner");
  return {
    ...actual,
    Toaster: vi.fn((props: Record<string, unknown>) => (
      <div data-testid="sonner-toaster" data-theme={String(props.theme)} />
    )),
  };
});

function ChooseTheme({ theme }: { theme: Theme }) {
  const ctx = useTheme();
  useEffect(() => {
    ctx.setTheme(theme);
  }, [ctx, theme]);
  return null;
}

describe("sonner Toaster acompanha o tema da aplicação (E053 / UI-005)", () => {
  it("tema escuro escolhido com sistema em claro entrega theme 'dark' ao Toaster", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    render(
      <ThemeProvider>
        <ChooseTheme theme="dark" />
        <Sonner />
      </ThemeProvider>,
    );
    expect(window.matchMedia).toHaveBeenCalledWith("(prefers-color-scheme: dark)");
    expect(screen.getByTestId("sonner-toaster").getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("tema claro escolhido com sistema em escuro entrega theme 'light' ao Toaster", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    render(
      <ThemeProvider>
        <ChooseTheme theme="light" />
        <Sonner />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("sonner-toaster").getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
