import { describe, it, expect } from "vitest";
import { getNextEvaluationStatus, canTriggerEvent, EvaluationStatus, EvaluationEvent } from "./stateMachine";

describe("Evaluation State Machine", () => {
  it("should transition from draft to sent on SEND event", () => {
    expect(getNextEvaluationStatus("draft", "SEND")).toBe("sent");
  });

  it("should not allow SUBMIT_SELF from draft status", () => {
    expect(canTriggerEvent("draft", "SUBMIT_SELF")).toBe(false);
    expect(getNextEvaluationStatus("draft", "SUBMIT_SELF")).toBe(null);
  });

  it("should allow FINALIZE only from manager_evaluation_done", () => {
    expect(canTriggerEvent("manager_evaluation_done", "FINALIZE")).toBe(true);
    expect(canTriggerEvent("draft", "FINALIZE")).toBe(false);
  });

  it("should have no exits from completed status", () => {
    const events: EvaluationEvent[] = ["SEND", "SUBMIT_SELF", "FINALIZE"];
    events.forEach(event => {
      expect(canTriggerEvent("completed", event)).toBe(false);
    });
  });
});
