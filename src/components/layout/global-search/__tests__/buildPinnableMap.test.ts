import { describe, it, expect } from "vitest";
import {
  buildPinnableMap,
  commandValues,
  normalizeValue,
} from "../buildPinnableMap";
import type { SearchIndex } from "@/hooks/useGlobalSearchIndex";
import type { RecentItem } from "@/hooks/useRecentSearches";

const emptyIndex: SearchIndex = {
  profiles: [],
  objectives: [],
  feedbacks: [],
  trainings: [],
};

describe("normalizeValue", () => {
  it("lowercases input", () => {
    expect(normalizeValue("PROFILE-p1-Ana COSTA")).toBe(
      normalizeValue("profile-p1-ana costa"),
    );
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeValue("  foo  ")).toBe("foo");
  });

  it("collapses internal whitespace", () => {
    expect(normalizeValue("foo    bar\t\nbaz")).toBe("foo bar baz");
  });
});

describe("buildPinnableMap", () => {
  it("returns an empty map when both pinned items and index are empty", () => {
    expect(buildPinnableMap([], [], null).size).toBe(0);
    expect(buildPinnableMap([], [], emptyIndex).size).toBe(0);
  });

  it("resolves a profile by its normalized value", () => {
    const data: SearchIndex = {
      ...emptyIndex,
      profiles: [
        {
          id: "p1",
          full_name: "Ana Costa",
          job_title: "Engineer",
          department: "Tech",
          avatar_url: null,
        },
      ],
    };

    const map = buildPinnableMap([], [], data);
    const key = normalizeValue(
      commandValues.profile("Ana Costa", "Engineer", "Tech"),
    );

    expect(map.get(key)).toEqual({
      id: "p1",
      kind: "profile",
      label: "Ana Costa",
      sublabel: "Engineer",
      path: "/feedback?to=p1",
    });
  });

  it("resolves an objective by its normalized value", () => {
    const data: SearchIndex = {
      ...emptyIndex,
      objectives: [
        {
          id: "o1",
          title: "Aumentar Receita",
          period: "2025-Q1",
          scope: "company",
          status: "in_progress",
        },
      ],
    };

    const map = buildPinnableMap([], [], data);
    const key = normalizeValue(
      commandValues.objective("Aumentar Receita", "2025-Q1", "company"),
    );

    expect(map.get(key)).toEqual({
      id: "o1",
      kind: "objective",
      label: "Aumentar Receita",
      sublabel: "2025-Q1 · company",
      path: "/metas?highlight=o1",
    });
  });

  it("resolves a feedback by its normalized value", () => {
    const data: SearchIndex = {
      ...emptyIndex,
      feedbacks: [
        {
          id: "f1",
          message: "Ótimo trabalho",
          type: "praise",
          created_at: "2025-01-01",
          from_name: "Ana",
          to_name: "Bruno",
        },
      ],
    };

    const map = buildPinnableMap([], [], data);
    const key = normalizeValue(
      commandValues.feedback("Ótimo trabalho", "Ana", "Bruno", "praise"),
    );

    expect(map.get(key)).toEqual({
      id: "f1",
      kind: "feedback",
      label: "Ótimo trabalho",
      sublabel: "Ana → Bruno · praise",
      path: "/feedback?id=f1",
    });
  });

  it("resolves a training by its normalized value", () => {
    const data: SearchIndex = {
      ...emptyIndex,
      trainings: [
        {
          id: "t1",
          title: "React Avançado",
          type: "course",
          duration_minutes: 120,
        },
      ],
    };

    const map = buildPinnableMap([], [], data);
    const key = normalizeValue(commandValues.training("React Avançado", "course"));

    expect(map.get(key)).toEqual({
      id: "t1",
      kind: "training",
      label: "React Avançado",
      sublabel: "course · 120min",
      path: "/treinamentos?id=t1",
    });
  });

  it("resolves a pinned item by its normalized value", () => {
    const pinned: RecentItem[] = [
      {
        id: "p1",
        kind: "profile",
        label: "Ana Costa",
        sublabel: "Engineer",
        path: "/feedback?to=p1",
        ts: 1,
      },
    ];

    const map = buildPinnableMap(pinned, [], null);
    const key = normalizeValue(commandValues.pinned("Ana Costa", "Engineer"));

    expect(map.get(key)).toMatchObject({
      id: "p1",
      kind: "profile",
      label: "Ana Costa",
      path: "/feedback?to=p1",
    });
  });

  it("resolves a recent item by its normalized value", () => {
    const recent: RecentItem[] = [
      {
        id: "p1",
        kind: "profile",
        label: "Ana Costa",
        sublabel: "Engineer",
        path: "/feedback?to=p1",
        ts: 1,
      },
    ];

    const map = buildPinnableMap([], recent, null);
    const key = normalizeValue(commandValues.recent("Ana Costa", "Engineer"));

    expect(map.get(key)).toMatchObject({
      id: "p1",
      kind: "profile",
      label: "Ana Costa",
      path: "/feedback?to=p1",
    });
  });

  it("does not collide between two distinct profiles", () => {
    const data: SearchIndex = {
      ...emptyIndex,
      profiles: [
        {
          id: "p1",
          full_name: "Ana Costa",
          job_title: "Engineer",
          department: "Tech",
          avatar_url: null,
        },
        {
          id: "p2",
          full_name: "Bruno Lima",
          job_title: "Designer",
          department: "Product",
          avatar_url: null,
        },
      ],
    };

    const map = buildPinnableMap([], [], data);
    expect(map.size).toBe(2);
    expect(
      map.get(normalizeValue(commandValues.profile("Ana Costa", "Engineer", "Tech")))?.id,
    ).toBe("p1");
    expect(
      map.get(
        normalizeValue(commandValues.profile("Bruno Lima", "Designer", "Product")),
      )?.id,
    ).toBe("p2");
  });

  it("uses the same value template that ResultsSection renders into the DOM", () => {
    // This test pins the contract: if either side changes its template, this
    // breaks before Cmd+D silently stops resolving items in production.
    const fullName = "Ana Costa";
    const jobTitle = "Engineer";
    const department = "Tech";

    // Reproduce the literal template from ResultsSection.tsx.
    const jsxValue = `colaborador ${fullName} ${jobTitle ?? ""} ${department ?? ""}`;
    const helperValue = commandValues.profile(fullName, jobTitle, department);

    expect(helperValue).toBe(jsxValue);
    expect(normalizeValue(helperValue)).toBe(normalizeValue(jsxValue));
  });

  it("handles nullable fields without producing undefined in the key", () => {
    const data: SearchIndex = {
      ...emptyIndex,
      profiles: [
        {
          id: "p1",
          full_name: "Ana",
          job_title: null,
          department: null,
          avatar_url: null,
        },
      ],
    };

    const map = buildPinnableMap([], [], data);
    const key = normalizeValue(commandValues.profile("Ana", null, null));

    expect(map.get(key)?.id).toBe("p1");
    // Make sure no key in the map contains the literal "undefined".
    for (const k of map.keys()) {
      expect(k).not.toContain("undefined");
    }
  });
});
