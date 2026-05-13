import { describe, it, expect } from "vitest";
import { renderWithProviders } from "../utils/renderWithProviders";
import { AppSidebar } from "./AppSidebar";
import { vi } from "vitest";

describe("AppSidebar", () => {
  it("should render correct status label", () => {
    const { getByLabelText } = renderWithProviders(
      <AppSidebar collapsed={false} onToggle={vi.fn()} />
    );
    expect(getByLabelText("Status do Sistema")).toBeTruthy();
  });
});
