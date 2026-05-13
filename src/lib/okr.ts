/**
 * Lógica de negócios para OKRs (Objectives and Key Results)
 */

export interface KeyResult {
  id: string;
  title: string;
  initial_value: number;
  current_value: number;
  target_value: number;
}

/**
 * Calcula o progresso de um Key Result específico.
 * @returns Progresso de 0 a 100
 */
export const computeKRProgress = (kr: KeyResult): number => {
  const total = kr.target_value - kr.initial_value;
  if (total === 0) return 100;
  
  const current = kr.current_value - kr.initial_value;
  const progress = (current / total) * 100;
  
  return Math.min(Math.max(progress, 0), 100);
};

/**
 * Calcula o progresso médio de um Objetivo com base em seus Key Results.
 */
export const computeObjectiveProgress = (krs: KeyResult[]): number => {
  if (krs.length === 0) return 0;
  
  const sum = krs.reduce((acc, kr) => acc + computeKRProgress(kr), 0);
  return Math.round(sum / krs.length);
};
