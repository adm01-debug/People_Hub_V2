import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, ThumbsUp, Lightbulb, HelpCircle, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useFeedbackMutations, useProfilesList, type FeedbackType } from "@/hooks/useFeedbacks";

const schema = z.object({
  to_id: z.string().uuid({ message: "Selecione um destinatário" }),
  type: z.enum(["praise", "constructive", "suggestion", "request"]),
  message: z.string().trim().min(10, "Mínimo 10 caracteres").max(1000, "Máximo 1000 caracteres"),
  is_public: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

const TYPE_OPTIONS: { value: FeedbackType; label: string; icon: typeof ThumbsUp; color: string }[] = [
  { value: "praise", label: "Elogio", icon: ThumbsUp, color: "text-success" },
  { value: "constructive", label: "Construtivo", icon: Lightbulb, color: "text-warning" },
  { value: "suggestion", label: "Sugestão", icon: HelpCircle, color: "text-info" },
  { value: "request", label: "Pedido", icon: Heart, color: "text-primary" },
];

export function FeedbackForm({ onSent }: { onSent?: () => void }) {
  const { profiles, loading: loadingProfiles } = useProfilesList();
  const { sendFeedback } = useFeedbackMutations();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { to_id: "", type: "praise", message: "", is_public: true },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    const { error } = await sendFeedback(values);
    setSubmitting(false);
    if (!error) {
      form.reset({ to_id: "", type: "praise", message: "", is_public: true });
      onSent?.();
    }
  });

  const message = form.watch("message");

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField
          control={form.control}
          name="to_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Para quem?</FormLabel>
              <FormControl>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  disabled={loadingProfiles}
                >
                  <option value="">{loadingProfiles ? "Carregando..." : "Selecione uma pessoa"}</option>
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name}
                      {p.job_title ? ` — ${p.job_title}` : ""}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo de feedback</FormLabel>
              <div className="grid grid-cols-2 gap-2">
                {TYPE_OPTIONS.map((opt) => {
                  const active = field.value === opt.value;
                  return (
                    <Button
                      key={opt.value}
                      type="button"
                      variant={active ? "default" : "outline"}
                      onClick={() => field.onChange(opt.value)}
                      className="justify-start h-auto py-3"
                    >
                      <opt.icon className={`h-4 w-4 mr-2 ${active ? "" : opt.color}`} />
                      <span className="text-sm">{opt.label}</span>
                    </Button>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mensagem</FormLabel>
              <FormControl>
                <Textarea placeholder="Escreva seu feedback aqui..." className="min-h-[120px] resize-none" {...field} />
              </FormControl>
              <div className="flex justify-between text-xs text-muted-foreground">
                <FormMessage />
                <span>{message.length}/1000</span>
              </div>
            </FormItem>
          )}
        />

        <div className="flex items-center justify-between">
          <FormField
            control={form.control}
            name="is_public"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2 space-y-0">
                <FormControl>
                  <Switch
                    id="feedback-is-public"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label="Tornar feedback público"
                  />
                </FormControl>
                <Label htmlFor="feedback-is-public" className="text-sm cursor-pointer">Feedback público</Label>
              </FormItem>
            )}
          />
          <Button type="submit" disabled={submitting} className="gradient-primary">
            <Send className="h-4 w-4 mr-2" />
            {submitting ? "Enviando..." : "Enviar"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
