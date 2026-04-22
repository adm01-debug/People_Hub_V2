import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Command, CommandList } from "@/components/ui/command";
import { ResultsSection } from "../ResultsSection";
import type { SearchIndex } from "@/hooks/useGlobalSearchIndex";

vi.mock("@/hooks/usePinnedLimit", () => ({
  usePinnedLimit: () => ({ limit: 10 }),
}));

const data: SearchIndex = {
  profiles: [
    { id: "p1", full_name: "Alice Pinned", job_title: "Eng", department: "Tech", avatar_url: null },
    { id: "p2", full_name: "Bob Free", job_title: "PM", department: "Tech", avatar_url: null },
  ],
  objectives: [
    { id: "o1", title: "Objetivo Fixado", period: "Q1", scope: "team" },
  ],
  feedbacks: [],
  trainings: [],
} as unknown as SearchIndex;

function renderResults(pinnedSet: Set<string>) {
  return render(
    <Command>
      <CommandList>
        <ResultsSection
          data={data}
          onSelect={() => {}}
          onTogglePin={() => {}}
          isPinned={(id, kind) => pinnedSet.has(`${kind}:${id}`)}
          hasPrecedingSection={false}
        />
      </CommandList>
    </Command>,
  );
}

describe("ResultsSection — pinned indicator", () => {
  it("shows 'Fixado' badge on pinned items only", () => {
    renderResults(new Set(["profile:p1", "objective:o1"]));
    const badges = screen.getAllByTestId("pinned-badge");
    expect(badges).toHaveLength(2);
  });

  it("does not show badge when nothing is pinned", () => {
    renderResults(new Set());
    expect(screen.queryByTestId("pinned-badge")).toBeNull();
  });

  it("applies primary border highlight to pinned rows", () => {
    renderResults(new Set(["profile:p1"]));
    const pinnedRow = screen.getByText("Alice Pinned").closest("[cmdk-item]");
    const freeRow = screen.getByText("Bob Free").closest("[cmdk-item]");
    expect(pinnedRow?.className).toContain("border-l-primary");
    expect(freeRow?.className).not.toContain("border-l-primary");
  });

  it("PinToggleButton title reflects state", () => {
    renderResults(new Set(["profile:p1"]));
    expect(screen.getByLabelText("Desafixar do Cmd+K")).toHaveAttribute(
      "title",
      "Desafixar do Cmd+K",
    );
    const fixarButtons = screen.getAllByLabelText("Fixar no Cmd+K");
    expect(fixarButtons.length).toBeGreaterThan(0);
    fixarButtons.forEach((btn) => expect(btn).toHaveAttribute("title", "Fixar no Cmd+K"));
  });
});
