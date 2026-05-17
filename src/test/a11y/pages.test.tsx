import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect } from "vitest";
import { axe } from "jest-axe";
import { waitFor } from "@testing-library/react";

import { renderWithProviders } from "../utils/renderWithProviders";

import { Dashboard } from "@/pages/Dashboard";
import { Metas } from "@/pages/Metas";
import { Feedback } from "@/pages/Feedback";
import { OneOnOne } from "@/pages/OneOnOne";
import Avaliacao from "@/pages/Avaliacao";
import { PDI } from "@/pages/PDI";
import { Clima } from "@/pages/Clima";
import { Treinamentos } from "@/pages/Treinamentos";

const axeOptions = {
  // color-contrast disabled: jsdom doesn't compute real colors → false negatives.
  // Contrast was audited manually + via the AAA high-contrast mode.
  rules: {
    "color-contrast": { enabled: false },
  },
  runOnly: { type: "tag" as const, values: ["wcag2a", "wcag2aa"] },
};

const pages: Array<[string, React.ComponentType]> = [
  ["Dashboard", Dashboard],
  ["Metas", Metas],
  ["Feedback", Feedback],
  ["OneOnOne", OneOnOne],
  ["Avaliacao", Avaliacao],
  ["PDI", PDI],
  ["Clima", Clima],
  ["Treinamentos", Treinamentos],
];

describe.each(pages)("a11y: %s", (_name, Page) => {
  it("não tem violações WCAG 2 A/AA", async () => {
    const { container } = renderWithProviders(<Page />);
    // Aguarda render assíncrono inicial (queries resolvem com [] imediatamente).
    await waitFor(() => {
      expect(container.querySelector("main, h1, [role='main']")).toBeTruthy();
    });
    const results = await axe(container, axeOptions);
    expect(results).toHaveNoViolations();
  }, 20000);
});
