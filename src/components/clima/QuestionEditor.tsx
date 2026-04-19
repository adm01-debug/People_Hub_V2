import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus } from "lucide-react";
import type { SurveyQuestion, QuestionType } from "@/hooks/useClimate";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  surveyId: string;
  surveyName: string;
  questions: SurveyQuestion[];
  onAdd: (input: { survey_id: string; text: string; type: QuestionType; position: number }) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

const TYPE_LABEL: Record<QuestionType, string> = {
  enps: "eNPS (0-10)",
  scale: "Escala (1-5)",
  text: "Texto livre",
  multiple_choice: "Múltipla escolha",
};

export function QuestionEditor({ open, onOpenChange, surveyId, surveyName, questions, onAdd, onRemove }: Props) {
  const [text, setText] = useState("");
  const [type, setType] = useState<QuestionType>("scale");
  const [adding, setAdding] = useState(false);

  const surveyQuestions = questions.filter((q) => q.survey_id === surveyId).sort((a, b) => a.position - b.position);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setAdding(true);
    await onAdd({
      survey_id: surveyId,
      text: text.trim(),
      type,
      position: surveyQuestions.length,
    });
    setText("");
    setAdding(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Perguntas — {surveyName}</DialogTitle>
          <DialogDescription>Adicione perguntas antes de ativar a pesquisa.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {surveyQuestions.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhuma pergunta ainda.</p>
          )}
          {surveyQuestions.map((q, i) => (
            <div key={q.id} className="flex items-start gap-3 rounded-lg border p-3">
              <span className="text-xs text-muted-foreground mt-1">{i + 1}.</span>
              <div className="flex-1">
                <p className="text-sm font-medium">{q.text}</p>
                <Badge variant="outline" className="mt-1 text-xs">{TYPE_LABEL[q.type]}</Badge>
              </div>
              <Button variant="ghost" size="icon" onClick={() => onRemove(q.id)} aria-label={`Remover pergunta ${i + 1}`}>
                <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdd} className="space-y-3 border-t pt-4">
          <div className="space-y-2">
            <Label>Nova pergunta</Label>
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex.: Você se sente reconhecido pelo seu trabalho?" />
          </div>
          <div className="flex gap-2">
            <Select value={type} onValueChange={(v) => setType(v as QuestionType)}>
              <SelectTrigger className="flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="enps">eNPS (0-10)</SelectItem>
                <SelectItem value="scale">Escala (1-5)</SelectItem>
                <SelectItem value="text">Texto livre</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" disabled={adding || !text.trim()}>
              <Plus className="h-4 w-4 mr-1" />
              Adicionar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
