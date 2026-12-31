import { useEffect, useState } from "react";
import { CheckCircle2, Circle, RotateCcw, ListChecks, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RealtimeStatus } from "@/lib/realtime";

const STORAGE_KEY = "hr:realtime-test-checklist";

export interface ChecklistChannel {
  name: string;
  lastStatus: RealtimeStatus | "PENDING";
  disposed?: boolean;
}

interface Step {
  id: string;
  title: string;
  action: string;
  success: string;
  scope: "online" | "offline" | "ambos";
  /** Passo conferido pelo próprio sistema a partir do estado dos canais realtime. */
  autoBySystem?: boolean;
}


const STEPS: Step[] = [
  {
    id: "login",
    title: "Login bem-sucedido",
    action: "Entre com suas credenciais e aguarde o Dashboard carregar.",
    success:
      "O dot de status no header aparece verde (Conectado) e o tooltip lista pelo menos 1 canal SUBSCRIBED.",
    scope: "ambos",
    autoBySystem: true,
  },
  {
    id: "navigate",
    title: "Navegação entre páginas",
    action: "Visite Feedback, Metas e PDI em sequência.",
    success:
      "Cada nova página adiciona canais à lista em /realtime-status — todos passam de PENDING → SUBSCRIBED em poucos segundos.",
    scope: "online",
  },
  {
    id: "log-baseline",
    title: "Log de eventos baseline",
    action: "Volte para /realtime-status e observe o painel 'Log de eventos ao vivo'.",
    success:
      "Há linhas SUBSCRIBED (verde) recentes, sem CHANNEL_ERROR ou TIMED_OUT.",
    scope: "online",
  },
  {
    id: "simulate-offline",
    title: "Simular offline (dev)",
    action:
      "Clique no botão de toggle de realtime no header (ícone Wi-Fi). O socket é desconectado.",
    success:
      "O dot fica amarelo com badge N/10. O log mostra CHANNEL_ERROR para cada canal e mensagens 'reconectando…'.",
    scope: "offline",
  },
  {
    id: "backoff",
    title: "Backoff visível",
    action: "Mantenha offline por 30–60s e observe o contador de tentativas.",
    success:
      "O contador N/10 cresce ao longo do tempo (1/10 → 2/10 → 3/10…) e o intervalo entre eventos aumenta (1s, 2s, 4s…).",
    scope: "offline",
  },
  {
    id: "reconnect",
    title: "Reconexão automática",
    action:
      "Clique novamente no toggle de realtime para religar o socket.",
    success:
      "O dot volta a verde em alguns segundos. Cada canal emite SUBSCRIBED no log com '(após N tentativas)'.",
    scope: "ambos",
  },
  {
    id: "tooltip",
    title: "Tooltip do dot informativo",
    action: "Passe o mouse sobre o dot no header em diferentes momentos.",
    success:
      "Mostra estado agregado + lista de canais com motivo (CLOSED, TIMED_OUT) e tentativas atuais.",
    scope: "ambos",
  },
  {
    id: "logout",
    title: "Logout limpa canais",
    action: "Faça logout pelo menu do usuário.",
    success:
      "Voltando para /realtime-status (após relogar), a lista anterior foi limpa — só os canais da nova sessão aparecem.",
    scope: "ambos",
  },
];

const SCOPE_META: Record<Step["scope"], { label: string; tone: string }> = {
  online: {
    label: "Online",
    tone: "bg-success/15 text-success border-success/30",
  },
  offline: {
    label: "Offline",
    tone: "bg-warning/15 text-warning border-warning/30",
  },
  ambos: {
    label: "Ambos",
    tone: "bg-muted text-muted-foreground border-border",
  },
};

function loadChecked(): Record<string, boolean> {
  try {
    const raw = window.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveChecked(state: Record<string, boolean>) {
  try {
    window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export interface RealtimeTestChecklistProps {
  channels: readonly ChecklistChannel[];
}

function hasSubscribedChannel(channels: readonly ChecklistChannel[]): boolean {
  return channels.some((c) => !c.disposed && c.lastStatus === "SUBSCRIBED");
}

export function RealtimeTestChecklist({ channels }: RealtimeTestChecklistProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const systemDone = hasSubscribedChannel(channels);

  useEffect(() => {
    setChecked(loadChecked());
  }, []);

  const toggle = (id: string) => {
    const step = STEPS.find((s) => s.id === id);
    // Passo conferido pelo sistema não pode ser desmarcado no clique
    if (!step || (step.autoBySystem && systemDone)) return;
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveChecked(next);
      return next;
    });
  };

  const reset = () => {
    setChecked({});
    saveChecked({});
  };

  const isStepDone = (step: Step) => !!checked[step.id] || (!!step.autoBySystem && systemDone);

  const completed = STEPS.filter(isStepDone).length;
  const total = STEPS.length;
  const allDone = completed === total;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-primary" />
            Checklist de teste manual
          </CardTitle>
          <CardDescription>
            Roteiro para validar a conectividade realtime online/offline. O progresso é
            salvo no navegador; os passos conferidos pelo sistema são marcados sozinhos.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={allDone ? "default" : "outline"} className="tabular-nums">
            {completed}/{total}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={completed === 0}
            aria-label="Resetar checklist"
          >
            <RotateCcw className="h-4 w-4 mr-1.5" />
            Resetar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2">
          {STEPS.map((step, idx) => {
            const done = isStepDone(step);
            const systemChecked = !!step.autoBySystem && systemDone;
            const scopeMeta = SCOPE_META[step.scope];
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => toggle(step.id)}
                  className={cn(
                    "w-full text-left rounded-lg border p-3 transition-colors hover:bg-accent/40 focus:outline-none focus:ring-2 focus:ring-ring",
                    done && "bg-success/5 border-success/30",
                  )}
                  aria-pressed={done}
                  aria-disabled={systemChecked || undefined}
                  tabIndex={systemChecked ? -1 : undefined}
                >
                  <div className="flex items-start gap-3">
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" aria-hidden />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-muted-foreground">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        <span
                          className={cn(
                            "font-medium text-sm",
                            done && "line-through opacity-70",
                          )}
                        >
                          {step.title}
                        </span>
                        <Badge variant="outline" className={cn("text-overline", scopeMeta.tone)}>
                          {scopeMeta.label}
                        </Badge>
                        {systemChecked && (
                          <Badge
                            variant="outline"
                            className="text-overline bg-primary/10 text-primary border-primary/30 gap-1"
                            data-testid={`system-checked-${step.id}`}
                          >
                            <ShieldCheck className="h-3 w-3" aria-hidden />
                            Conferido pelo sistema
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        <span className="font-semibold text-foreground">Ação:</span>{" "}
                        {step.action}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        <span className="font-semibold text-success">Sucesso:</span>{" "}
                        {step.success}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
        {allDone && (
          <p className="mt-3 text-sm text-success font-medium">
            ✓ Todos os passos concluídos — comportamento online/offline validado.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
