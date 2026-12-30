import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useOpinionChannelMutations, OPINION_CATEGORIES } from "@/hooks/useOpinionChannel";

const MAX = 4000;

interface Props {
  onSent?: () => void;
}

export function OpinionComposeForm({ onSent }: Props) {
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<string>("");
  const { submitMessage } = useOpinionChannelMutations();

  const remaining = MAX - body.length;
  const canSend = body.trim().length > 0 && remaining >= 0 && !submitMessage.isPending;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSend) return;
    submitMessage.mutate(
      { body, category: category || null },
      {
        onSuccess: () => {
          setBody("");
          setCategory("");
          onSent?.();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-md border border-input bg-muted/40 p-3 text-sm text-muted-foreground">
        Este canal é <strong>anônimo para o RH</strong>. Apenas você enxerga o vínculo entre a
        mensagem e o seu nome, então o retorno acontece aqui mesmo, na thread da mensagem.
      </div>

      <div className="space-y-2">
        <Label htmlFor="opinion-category">Assunto</Label>
        <NativeSelect
          id="opinion-category"
          aria-label="Assunto da mensagem"
          value={category}
          onValueChange={setCategory}
          placeholder="Selecione o assunto (opcional)"
          options={OPINION_CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="opinion-body">Mensagem</Label>
        <Textarea
          id="opinion-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          maxLength={MAX}
          placeholder="Escreva com liberdade. Não há identificação para quem lê."
        />
        <p className="text-xs text-muted-foreground">
          {remaining} caractere(s) restante(s)
        </p>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={!canSend}>
          {submitMessage.isPending ? "Enviando..." : "Enviar mensagem"}
        </Button>
      </div>
    </form>
  );
}