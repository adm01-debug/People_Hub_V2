import { logger } from "./logger";

/**
 * Implementação simplificada do padrão Circuit Breaker para chamadas de rede/edge functions.
 */

export enum CircuitState {
  CLOSED, // Operação normal
  OPEN,   // Falha persistente, bloqueia chamadas
  HALF_OPEN // Testando se o serviço voltou
}

interface CircuitBreakerConfig {
  failureThreshold: number; // Qtd falhas para abrir o circuito
  recoveryTimeout: number;  // Tempo (ms) para tentar half-open
}

const defaultConfig: CircuitBreakerConfig = {
  failureThreshold: 3,
  recoveryTimeout: 30000, // 30s
};

class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failures: number = 0;
  private lastFailureTime: number | null = null;

  constructor(private name: string, private config: CircuitBreakerConfig = defaultConfig) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (Date.now() - (this.lastFailureTime || 0) > this.config.recoveryTimeout) {
        this.state = CircuitState.HALF_OPEN;
        logger.info(`[CircuitBreaker] ${this.name} entrando em HALF_OPEN`);
      } else {
        const error = new Error(`Circuit Breaker [${this.name}] is OPEN`);
        logger.error(`[CircuitBreaker] Chamada bloqueada em ${this.name} (Circuito ABERTO)`);
        throw error;
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error);
      throw error;
    }
  }

  private onSuccess() {
    if (this.state !== CircuitState.CLOSED) {
      logger.info(`[CircuitBreaker] ${this.name} FECHADO após sucesso.`);
    }
    this.failures = 0;
    this.state = CircuitState.CLOSED;
    this.lastFailureTime = null;
  }

  private onFailure(error: unknown) {
    this.failures++;
    this.lastFailureTime = Date.now();
    logger.warn(`[CircuitBreaker] Falha em ${this.name} (${this.failures}/${this.config.failureThreshold})`, error);
    
    if (this.failures >= this.config.failureThreshold) {
      this.state = CircuitState.OPEN;
      logger.error(`[CircuitBreaker] ${this.name} ABERTO devido a falhas consecutivas.`);
    }
  }

  getState() {
    return this.state;
  }
}

const breakers = new Map<string, CircuitBreaker>();

/**
 * Wrapper para adicionar Circuit Breaker a uma função assíncrona.
 */
export function withCircuitBreaker<T>(name: string, fn: () => Promise<T>): Promise<T> {
  let breaker = breakers.get(name);
  if (!breaker) {
    breaker = new CircuitBreaker(name);
    breakers.set(name, breaker);
  }
  return breaker.execute(fn);
}

