import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

interface Props {
  onConfirm: () => Promise<void> | void;
  size?: "sm" | "default";
  variant?: "default" | "outline" | "secondary";
}

/**
 * Botão de confirmação de presença com estado otimista.
 * Desabilita durante a chamada para evitar duplo clique.
 */
export function ConfirmAttendanceButton({ onConfirm, size = "sm", variant = "outline" }: Props) {
  const [pending, setPending] = useState(false);
  const handle = async () => {
    if (pending) return;
    setPending(true);
    try {
      await onConfirm();
    } finally {
      setPending(false);
    }
  };
  return (
    <Button
      size={size}
      variant={variant}
      onClick={handle}
      disabled={pending}
      aria-label="Confirmar presença na reunião 1:1"
    >
      <CheckCircle2 className="h-4 w-4 mr-2" />
      {pending ? "Confirmando..." : "Confirmar presença"}
    </Button>
  );
}
