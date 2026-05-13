import "../../../src/test/mocks/supabase";
import "../../../src/test/mocks/auth";
import { describe, it, expect, vi } from "vitest";
import { renderWithProviders } from "../../test/utils/renderWithProviders";
import { AppSidebar } from "./AppSidebar";


describe("AppSidebar", () => {
  it("should render correct status label", () => {
    const { getByLabelText } = renderWithProviders(
      <AppSidebar collapsed={false} onToggle={vi.fn()} />
    );
    expect(getByLabelText("Status do Sistema")).toBeTruthy();
  });
});

