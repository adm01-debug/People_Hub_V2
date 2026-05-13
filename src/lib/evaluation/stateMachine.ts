/**
 * Máquina de estados simples para o ciclo de vida de uma avaliação.
 * Garante que transições inválidas sejam evitadas (ex: pular de 'draft' para 'completed').
 */

export type EvaluationStatus = "draft" | "sent" | "self_evaluation_done" | "peer_evaluation_done" | "manager_evaluation_done" | "completed";

export type EvaluationEvent = "SEND" | "SUBMIT_SELF" | "SUBMIT_PEER" | "SUBMIT_MANAGER" | "FINALIZE" | "ARCHIVE";

const transitions: Record<EvaluationStatus, Partial<Record<EvaluationEvent, EvaluationStatus>>> = {
  draft: {
    SEND: "sent",
    ARCHIVE: "completed", // Simplificação para deleção lógica
  },
  sent: {
    SUBMIT_SELF: "self_evaluation_done",
  },
  self_evaluation_done: {
    SUBMIT_PEER: "peer_evaluation_done",
  },
  peer_evaluation_done: {
    SUBMIT_MANAGER: "manager_evaluation_done",
  },
  manager_evaluation_done: {
    FINALIZE: "completed",
  },
  completed: {},
};

/**
 * Retorna o próximo status com base no evento, ou null se a transição for inválida.
 */
export const getNextEvaluationStatus = (currentStatus: EvaluationStatus, event: EvaluationEvent): EvaluationStatus | null => {
  return transitions[currentStatus]?.[event] || null;
};

/**
 * Verifica se um evento pode ser disparado no status atual.
 */
export const canTriggerEvent = (currentStatus: EvaluationStatus, event: EvaluationEvent): boolean => {
  return !!transitions[currentStatus]?.[event];
};
