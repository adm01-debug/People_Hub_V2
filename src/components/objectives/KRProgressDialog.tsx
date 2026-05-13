import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useObjectiveMutations } from "@/hooks/useObjectiveMutations";
import type { KeyResult, KRUpdate } from "@/hooks/objectives.types";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export function KRProgressDialog({ kr, trigger }: { kr: KeyResult; trigger: React.ReactNode }) {
  const { updateKeyResultProgress, getKRUpdates } = useObjectiveMutations();
  const [open, setOpen] = useState(false);
  const [newValue, setNewValue] = useState(String(kr.current_value));
  const [comment, setComment] = useState("");
  const [history, setHistory] = useState<KRUpdate[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNewValue(String(kr.current_value));
      setComment("");
      getKRUpdates(kr.id).then(setHistory);
    }
  }, [open, kr.id, kr.current_value]);

  const submit = async () => {
    setSaving(true);
    await updateKeyResultProgress({
      kr_id: kr.id,
      previous_value: kr.current_value,
      new_value: Number(newValue),
      version: kr.version,
      comment,
    });
    setSaving(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Atualizar progresso</DialogTitle>
          <p className="text-sm text-muted-foreground">{kr.title}</p>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Valor atual</Label>
              <Input type="number" value={newValue} onChange={(e) => setNewValue(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Meta</Label>
              <Input value={kr.target_value} disabled />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Comentário (opcional)</Label>
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="O que mudou?" />
          </div>
          {history.length > 0 && (
            <div className="space-y-2 pt-2 border-t">
              <Label className="text-muted-foreground">Histórico recente</Label>
              <div className="max-h-40 overflow-y-auto space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="text-sm p-2 rounded bg-muted/50">
                    <div className="flex justify-between">
                      <span className="font-medium">{h.previous_value} → {h.new_value}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(h.created_at), { addSuffix: true, locale: ptBR })}
                      </span>
                    </div>
                    {h.comment && <p className="text-xs text-muted-foreground mt-1">{h.comment}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
