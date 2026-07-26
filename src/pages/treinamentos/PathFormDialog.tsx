import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { LearningPathWithProgress } from "@/hooks/useLearningPaths";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

export interface PathFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Trilha em edição; ausente significa criação. */
  path?: LearningPathWithProgress | null;
  trainings: TrainingWithEnrollment[];
  onSave: (
    input: {
      id?: string;
      title: string;
      description: string | null;
      category: string | null;
      points_reward: number;
      is_published: boolean;
    },
    trainingIds: string[],
  ) => Promise<boolean>;
}

/** Formulário administrativo para criar/editar trilhas e ordenar seus cursos. */
export function PathFormDialog({
  open,
  onOpenChange,
  path,
  trainings,
  onSave,
}: PathFormDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [points, setPoints] = useState(100);
  const [published, setPublished] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Reidrata o formulário sempre que o diálogo abre para uma trilha diferente.
  useEffect(() => {
    if (!open) return;
    setTitle(path?.title ?? "");
    setDescription(path?.description ?? "");
    setCategory(path?.category ?? "");
    setPoints(path?.points_reward ?? 100);
    setPublished(path?.is_published ?? false);
    setSelected(
      (path?.items ?? [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((i) => i.training_id),
    );
    setSaving(false);
  }, [open, path]);

  const trainingById = useMemo(
    () => new Map(trainings.map((t) => [t.id, t])),
    [trainings],
  );

  const available = useMemo(
    () => trainings.filter((t) => !selected.includes(t.id)),
    [trainings, selected],
  );

  const move = (index: number, delta: number) => {
    setSelected((prev) => {
      const next = prev.slice();
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const canSave = title.trim().length >= 3 && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    const ok = await onSave(
      {
        id: path?.id,
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        points_reward: Number.isFinite(points) ? Math.max(0, Math.trunc(points)) : 0,
        is_published: published,
      },
      selected,
    );
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{path ? "Editar trilha" : "Nova trilha"}</DialogTitle>
          <DialogDescription>
            Defina os dados da trilha e a ordem dos cursos que a compõem.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="path-title">Título</Label>
            <Input
              id="path-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Trilha de Liderança"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="path-description">Descrição</Label>
            <Textarea
              id="path-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Objetivo e público-alvo da trilha"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="path-category">Categoria</Label>
              <Input
                id="path-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Ex.: Liderança"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="path-points">Pontos ao concluir</Label>
              <Input
                id="path-points"
                type="number"
                min={0}
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch id="path-published" checked={published} onCheckedChange={setPublished} />
            <Label htmlFor="path-published" className="cursor-pointer">
              Publicar trilha (visível para todos)
            </Label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Cursos da trilha ({selected.length})</Label>
              <ScrollArea className="h-48 rounded-md border p-2">
                {selected.length === 0 ? (
                  <p className="p-2 text-sm text-muted-foreground">
                    Nenhum curso selecionado.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {selected.map((id, index) => (
                      <li
                        key={id}
                        className="flex items-center gap-1 rounded-md bg-muted/50 px-2 py-1"
                      >
                        <span className="flex-1 truncate text-sm">
                          {index + 1}. {trainingById.get(id)?.title ?? "Curso removido"}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          aria-label="Mover para cima"
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          aria-label="Mover para baixo"
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          aria-label="Remover curso"
                          onClick={() =>
                            setSelected((prev) => prev.filter((t) => t !== id))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </ScrollArea>
            </div>

            <div className="space-y-2">
              <Label>Cursos disponíveis</Label>
              <ScrollArea className="h-48 rounded-md border p-2">
                {available.length === 0 ? (
                  <p className="p-2 text-sm text-muted-foreground">
                    Todos os cursos já foram adicionados.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {available.map((t) => (
                      <li key={t.id} className="flex items-center gap-2 px-2 py-1">
                        <Checkbox
                          id={`training-${t.id}`}
                          checked={false}
                          onCheckedChange={() => setSelected((prev) => [...prev, t.id])}
                        />
                        <Label
                          htmlFor={`training-${t.id}`}
                          className={cn("flex-1 cursor-pointer truncate text-sm font-normal")}
                        >
                          {t.title}
                        </Label>
                      </li>
                    ))}
                  </ul>
                )}
              </ScrollArea>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={!canSave}>
            {saving ? "Salvando..." : "Salvar trilha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
