import { describe, it, expect, vi } from "vitest";
import { withCircuitBreaker, CircuitState } from "./resilience";

describe("Circuit Breaker", () => {
  it("should return result on success", async () => {
    const fn = vi.fn().mockResolvedValue("success");
    const result = await withCircuitBreaker("test-1", fn);
    expect(result).toBe("success");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("should open after failures", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("fail"));
    
    // Fail 3 times (default threshold)
    await expect(withCircuitBreaker("test-2", fn)).rejects.toThrow("fail");
    await expect(withCircuitBreaker("test-2", fn)).rejects.toThrow("fail");
    await expect(withCircuitBreaker("test-2", fn)).rejects.toThrow("fail");
    
    // 4th call should be blocked by circuit breaker
    await expect(withCircuitBreaker("test-2", fn)).rejects.toThrow("Circuit Breaker [test-2] is OPEN");
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
