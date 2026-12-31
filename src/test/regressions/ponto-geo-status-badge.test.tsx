/**
 * Regressão E033: o selo do cabeçalho do Ponto deve refletir o estado real da
 * geolocalização (antes era fixo "Geolocalização Ativa", verde, sempre) e o
 * card falso "Notificações Push / Ativado" não deve existir em Configurações.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { screen } from "@testing-library/react";
import { render } from "@testing-library/react";
import { Tabs } from "@/components/ui/tabs";
import { PontoTabsBar } from "@/pages/ponto/PontoTabsBar";
import type { GeoStatus } from "@/hooks/useGeolocation";

function renderBar(geoStatus: GeoStatus) {
  return render(
    <Tabs defaultValue="register">
      <PontoTabsBar canReview={false} geoStatus={geoStatus} />
    </Tabs>,
  );
}

describe("selo de geolocalização do Ponto (E033)", () => {
  it("mostra 'Geolocalização ativa' quando a permissão foi concedida", () => {
    renderBar("granted");
    expect(screen.getByText("Geolocalização ativa")).toBeTruthy();
    expect(screen.queryByText("Geolocalização Ativa")).toBeNull();
  });

  it("mostra 'Verificando localização' enquanto ainda está pedindo", () => {
    renderBar("requesting");
    expect(screen.getByText("Verificando localização")).toBeTruthy();
    expect(screen.queryByText("Geolocalização ativa")).toBeNull();
  });

  it("mostra 'Localização indisponível' quando negada ou com erro", () => {
    for (const status of ["denied", "unavailable", "error"] as GeoStatus[]) {
      const { unmount } = renderBar(status);
      expect(screen.getByText("Localização indisponível")).toBeTruthy();
      expect(screen.queryByText("Geolocalização ativa")).toBeNull();
      unmount();
    }
  });

  it("SettingsTab não exibe o card falso de notificações push", () => {
    const source = readFileSync(resolve(process.cwd(), "src/pages/ponto/SettingsTab.tsx"), "utf8");
    expect(source).not.toContain("Notificações Push");
    expect(source).not.toContain("Preferências pessoais");
    expect(source).not.toMatch(/>\s*Ativado\s*</);
  });
});
