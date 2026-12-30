import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Search, ClipboardCheck, Loader2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCycleConfig } from "@/hooks/useCycleConfig";
import { toast } from "sonner";

interface Profile {
  id: string;
  full_name: string;
  job_title: string | null;
  manager_id: string | null;
}

type EvaluationInput = {
  cycle_id: string;
  evaluator_id: string;
  evaluee_id: string;
  type: "self" | "peer" | "manager" | "subordinate";
};

interface Props {
  cycleId: string;
  cycleName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (evaluations: EvaluationInput[]) => Promise<unknown>;
}

export function GenerateEvaluationsDialog({
  cycleId,
  cycleName,
  open,
  onOpenChange,
  onGenerate,
}: Props) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [type, setType] = useState<"self" | "manager" | "auto">("auto");
  const { generateAssignments } = useCycleConfig(cycleId);

  useEffect(() => {
    if (open) {
      setLoading(true);
      (async () => {
        const { data } = await supabase
          .from("profiles")
          .select("id, full_name, job_title, manager_id")
          .order("full_name");
        setProfiles((data || []) as Profile[]);
        setLoading(false);
      })();
    } else {
      setSelectedIds(new Set());
      setSearch("");
    }
  }, [open]);

  const filteredProfiles = profiles.filter(
    (p) =>
      p.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (p.job_title?.toLowerCase() || "").includes(search.toLowerCase())
  );

  const toggleAll = () => {
    if (selectedIds.size === filteredProfiles.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProfiles.map((p) => p.id)));
    }
  };

  const toggleOne = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleGenerate = async () => {
    // Modo automático: delega ao banco a montagem da matriz de avaliadores
    // conforme o tipo do ciclo (90/180/360), ignorando a seleção manual.
    if (type === "auto") {
      setSubmitting(true);
      const res = await generateAssignments();
      setSubmitting(false);
      if (res) onOpenChange(false);
      return;
    }
    if (selectedIds.size === 0) return;
    setSubmitting(true);

    const evaluations: EvaluationInput[] = [];

    selectedIds.forEach((evalueeId) => {
      const evaluee = profiles.find((p) => p.id === evalueeId);
      if (!evaluee) return;

      if (type === "self") {
        evaluations.push({
          cycle_id: cycleId,
          evaluator_id: evalueeId,
          evaluee_id: evalueeId,
          type: "self",
        });
      } else if (type === "manager" && evaluee.manager_id) {
        evaluations.push({
          cycle_id: cycleId,
          evaluator_id: evaluee.manager_id,
          evaluee_id: evalueeId,
          type: "manager",
        });
      }
    });

    if (evaluations.length === 0) {
      toast.error("Nenhuma avaliação pôde ser gerada (verifique se os colaboradores possuem gestores).");
      setSubmitting(false);
      return;
    }

    await onGenerate(evaluations);
    setSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            Gerar Avaliações em Massa
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Ciclo: <span className="font-medium text-foreground">{cycleName}</span>
          </p>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex bg-muted p-1 rounded-md">
            <Button
              variant={type === "auto" ? "default" : "ghost"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => setType("auto")}
            >
              Matriz automática
            </Button>
            <Button
              variant={type === "manager" ? "default" : "ghost"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => setType("manager")}
            >
              Gestor → Liderado
            </Button>
            <Button
              variant={type === "self" ? "default" : "ghost"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => setType("self")}
            >
              Autoavaliação
            </Button>
          </div>

          {type === "auto" ? (
            <p className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              A matriz de avaliadores será montada automaticamente pelo banco conforme o tipo do
              ciclo (90º, 180º ou 360º), respeitando hierarquia, limite de pares e avaliações já
              existentes. Nenhuma duplicata é criada.
            </p>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar colaborador..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {selectedIds.size} selecionados
                </span>
                <Button variant="ghost" size="sm" onClick={toggleAll} className="h-7 text-xs">
                  {selectedIds.size === filteredProfiles.length
                    ? "Desmarcar todos"
                    : "Selecionar todos"}
                </Button>
              </div>

              <ScrollArea className="h-[250px] border rounded-md p-2">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredProfiles.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <Users className="h-8 w-8 text-muted-foreground/40 mb-2" />
                    <p className="text-sm text-muted-foreground">Nenhum colaborador encontrado.</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filteredProfiles.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-3 p-2 rounded-sm hover:bg-muted/50 cursor-pointer"
                        onClick={() => toggleOne(p.id)}
                      >
                        <Checkbox
                          checked={selectedIds.has(p.id)}
                          onCheckedChange={() => toggleOne(p.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium leading-none truncate">{p.full_name}</p>
                          {p.job_title && (
                            <p className="text-overline text-muted-foreground truncate">
                              {p.job_title}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={submitting || (type !== "auto" && selectedIds.size === 0)}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Gerar Avaliações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
