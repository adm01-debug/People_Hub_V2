import type { KeyResult } from "@/hooks/objectives.types";

/**
 * Calcula o progresso de um Key Result individual.
 */
export function computeKRProgress(kr: Pick<KeyResult, "start_value" | "target_value" | "current_value">): number {
  const { start_value, target_value, current_value } = kr;
  if (start_value === target_value) return 100;
  
  const total = target_value - start_value;
  const current = current_value - start_value;
  
  // Lida com métricas decrescentes (ex: reduzir bugs de 100 para 10)
  const progress = (current / total) * 100;
  
  return Math.min(Math.max(progress, 0), 100);
}

/**
 * Calcula o progresso médio de um Objetivo baseado em seus Key Results.
 */
export function computeObjectiveProgress(keyResults: Pick<KeyResult, "start_value" | "target_value" | "current_value">[]): number {
  if (keyResults.length === 0) return 0;
  
  const totalProgress = keyResults.reduce((sum, kr) => sum + computeKRProgress(kr), 0);
  return totalProgress / keyResults.length;
}
