import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Check } from "lucide-react";

interface Props {
  meetingId: string;
  initialValue: string | null;
  onSave: (notes: string) => Promise<void> | void;
}

export function MeetingNotesEditor({ meetingId, initialValue, onSave }: Props) {
  const [value, setValue] = useState(initialValue ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const lastSaved = useRef(initialValue ?? "");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setValue(initialValue ?? "");
    lastSaved.current = initialValue ?? "";
  }, [meetingId, initialValue]);

  useEffect(() => {
    if (value === lastSaved.current) return;
    setStatus("saving");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      await onSave(value);
      lastSaved.current = value;
      setStatus("saved");
      window.setTimeout(() => setStatus("idle"), 1200);
    }, 800);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Anotações</p>
        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
          {status === "saving" && (<><Loader2 className="h-3 w-3 animate-spin" /> Salvando...</>)}
          {status === "saved" && (<><Check className="h-3 w-3 text-success" /> Salvo</>)}
        </span>
      </div>
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="O que foi conversado? Decisões, contexto, follow-ups..."
        rows={4}
      />
    </div>
  );
}
