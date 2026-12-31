/**
 * Regressão: o kit `@/components/ui/chart` (ChartContainer/ChartTooltip/ChartLegend)
 * precisa ficar ligado ao Recharts nos gráficos que o usam. Sem o ChartContainer,
 * o `config` não gera as CSS vars `--color-*` e as séries renderizam sem cor.
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { FeedbackTrendChart } from "@/components/charts/FeedbackTrendChart";
import { OKRProgressChart } from "@/components/charts/OKRProgressChart";

// O Recharts mede o container via ResizeObserver; no jsdom o stub do setup não
// reporta tamanho, então nada (legendas, eixos) chega a ser desenhado.
const W = 800;
const H = 300;
class SizedResizeObserver {
  cb: ResizeObserverCallback;
  constructor(cb: ResizeObserverCallback) {
    this.cb = cb;
  }
  observe(el: Element) {
    this.cb(
      [{ target: el, contentRect: { width: W, height: H } } as unknown as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
  unobserve() {}
  disconnect() {}
}
const stubDimensions = () => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = SizedResizeObserver;
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = SizedResizeObserver;
};

const config = {
  praise: { label: "Elogios", color: "hsl(var(--chart-3))" },
  suggestion: { label: "Sugestões", color: "hsl(var(--chart-5))" },
} satisfies ChartConfig;

describe("kit de gráficos religado", () => {
  it("ChartContainer injeta as CSS vars de cor do config", () => {
    const { container } = render(
      <ChartContainer config={config}>
        <div />
      </ChartContainer>,
    );
    const style = container.querySelector("style");
    expect(style?.innerHTML).toContain("--color-praise");
    expect(style?.innerHTML).toContain("hsl(var(--chart-3))");
  });

  it("FeedbackTrendChart usa o kit e mantém os rótulos das séries", () => {
    stubDimensions();
    const { container } = render(
      <FeedbackTrendChart data={[{ month: "Jan", praise: 1, constructive: 2, suggestion: 3 }]} />,
    );
    expect(container.querySelector("[data-chart]")?.getAttribute("data-chart")).toBeTruthy();
    expect(screen.getAllByText("Elogios").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Construtivos").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sugestões").length).toBeGreaterThan(0);
  });

  it("OKRProgressChart usa o kit e mantém os rótulos das séries", () => {
    stubDimensions();
    const { container } = render(
      <OKRProgressChart
        data={[{ quarter: "Q1", concluidos: 1, emAndamento: 2, atrasados: 0 }]}
        meta={5}
      />,
    );
    expect(container.querySelector("[data-chart]")?.getAttribute("data-chart")).toBeTruthy();
    expect(screen.getAllByText("Concluídos").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Em Andamento").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Atrasados").length).toBeGreaterThan(0);
  });
});
