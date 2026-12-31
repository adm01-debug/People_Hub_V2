import { describe, it, expect, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { renderWithProviders } from "../utils/renderWithProviders";

const hasRoleMock = vi.hoisted(() => ({
  roles: new Set<string>(),
  check(role: string) {
    return hasRoleMock.roles.has(role);
  },
}));

vi.mock("@/hooks/useAuth", async () => {
  const { createElement } = await import("react");
  return {
    AuthProvider: ({ children }: { children: React.ReactNode }) => createElement(createElement, null, children),
    useAuth: () => ({ hasRole: (role: string) => hasRoleMock.check(role) }),
  };
});

import { OpinionChannelTab } from "@/components/clima/OpinionChannelTab";

describe("diag", () => {
  it("colaborador", () => {
    hasRoleMock.roles = new Set<string>();
    renderWithProviders(<OpinionChannelTab />);
    console.log("DIAG_CHECK", hasRoleMock.check("admin"));
    console.log("DIAG_COLAB", document.querySelector('[aria-label="Filtrar por status"]') ? "PRESENTE" : "AUSENTE");
    cleanup();
    hasRoleMock.roles = new Set(["admin"]);
    renderWithProviders(<OpinionChannelTab />);
    console.log("DIAG_ADMIN", document.querySelector('[aria-label="Filtrar por status"]') ? "PRESENTE" : "AUSENTE");
    expect(true).toBe(true);
  });
});