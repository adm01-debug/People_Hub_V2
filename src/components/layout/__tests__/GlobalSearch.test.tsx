import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

const navigateMock = vi.fn();
const addRecentMock = vi.fn();
const clearRecentMock = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("@/hooks/useGlobalSearchIndex", () => ({
  useGlobalSearchIndex: () => ({
    data: {
      profiles: [
        {
          id: "p1",
          full_name: "Ana Costa",
          job_title: "Engineer",
          department: "Tech",
          avatar_url: null,
        },
      ],
      objectives: [
        {
          id: "o1",
          title: "Aumentar receita",
          period: "2025-Q1",
          scope: "company",
          status: "in_progress",
        },
      ],
      feedbacks: [],
      trainings: [],
    },
    loading: false,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/useRecentSearches", async () => {
  const actual = await vi.importActual<typeof import("@/hooks/useRecentSearches")>(
    "@/hooks/useRecentSearches"
  );
  return {
    ...actual,
    useRecentSearches: () => ({
      items: [],
      add: addRecentMock,
      clear: clearRecentMock,
    }),
  };
});

import { GlobalSearch } from "@/components/layout/GlobalSearch";

describe("GlobalSearch", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    addRecentMock.mockClear();
    clearRecentMock.mockClear();
  });

  it("opens via Ctrl+K shortcut", async () => {
    renderWithProviders(<GlobalSearch />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(
      await screen.findByPlaceholderText(/Buscar colaboradores/i)
    ).toBeInTheDocument();
  });

  it("filters results when typing", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, "Costa");

    expect(await screen.findByText("Ana Costa")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText("Aumentar receita")).not.toBeInTheDocument();
    });
  });

  it("navigates and records recent on selecting a result", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, "Ana");

    const item = await screen.findByText("Ana Costa");
    await user.click(item);

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/feedback?to=p1");
    });
    expect(addRecentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "p1",
        kind: "profile",
        label: "Ana Costa",
        path: "/feedback?to=p1",
      })
    );
    await waitFor(() => {
      expect(screen.queryByPlaceholderText(/Buscar colaboradores/i)).not.toBeInTheDocument();
    });
  });
});
