/**
 * Lógica de negócios para OKRs (Objectives and Key Results)
 */

export interface KeyResult {
  id: string;
  title: string;
  start_value: number;
  current_value: number;
  target_value: number;
}

/**
 * Devolve os trimestres (no formato "Q1 2027") do ano anterior, do atual e do
 * seguinte a data informada, em ordem cronologica.
 */
export const getPeriodOptions = (base: Date = new Date()): string[] => {
  const year = base.getFullYear();
  const options: string[] = [];
  for (let y = year - 1; y <= year + 1; y++) {
    for (let q = 1; q <= 4; q++) {
      options.push(`Q${q} ${y}`);
    }
  }
  return options;
};

/**
 * Devolve o trimestre corrente no formato "Q1 2027".
 */
export const getCurrentPeriod = (base: Date = new Date()): string => {
  const quarter = Math.floor(base.getMonth() / 3) + 1;
  return `Q${quarter} ${base.getFullYear()}`;
};

/**
 * Calcula o progresso de um Key Result específico.
 * @returns Progresso de 0 a 100
 */
export const computeKRProgress = (kr: KeyResult): number => {
  const total = kr.target_value - kr.start_value;
  if (total === 0) return 100;
  
  const current = kr.current_value - kr.start_value;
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

