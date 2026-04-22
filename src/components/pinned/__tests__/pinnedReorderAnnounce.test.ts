import { describe, it, expect, vi } from "vitest";
import {
  announceReorderResult,
  announceReorderNoOp,
} from "@/components/pinned/pinnedReorderAnnounce";

describe("pinnedReorderAnnounce", () => {
  it("announceReorderResult sem oldIndex anuncia apenas posição final", () => {
    const announce = vi.fn();
    announceReorderResult(announce, "Ana", 0, 3);
    expect(announce).toHaveBeenCalledWith("Ana movido para posição 1 de 3.", "polite");
  });

  it("announceReorderResult com oldIndex inclui origem", () => {
    const announce = vi.fn();
    announceReorderResult(announce, "Ana", 0, 3, 2);
    expect(announce).toHaveBeenCalledWith(
      "Ana movido da posição 3 para posição 1 de 3.",
      "polite",
    );
  });

  it("announceReorderResult ignora oldIndex igual ao newIndex", () => {
    const announce = vi.fn();
    announceReorderResult(announce, "Ana", 1, 3, 1);
    expect(announce).toHaveBeenCalledWith("Ana movido para posição 2 de 3.", "polite");
  });

  it("announceReorderNoOp first → primeira posição", () => {
    const announce = vi.fn();
    announceReorderNoOp(announce, "Ana", "first");
    expect(announce).toHaveBeenCalledWith("Ana já está na primeira posição.", "polite");
  });

  it("announceReorderNoOp last → última posição", () => {
    const announce = vi.fn();
    announceReorderNoOp(announce, "Ana", "last");
    expect(announce).toHaveBeenCalledWith("Ana já está na última posição.", "polite");
  });
});
