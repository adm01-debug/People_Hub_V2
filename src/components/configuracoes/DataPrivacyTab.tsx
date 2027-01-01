import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Download, Loader2, Lock, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { toLocalDateString } from "@/lib/dates";

export function DataPrivacyTab() {
  const { user, signOut } = useAuth();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");

  const canConfirmDeletion = !!user?.email && confirmationText.trim() === user.email;

  // Registro do titular: log_security_event teve o EXECUTE revogado de authenticated.
  const logOwnEvent = async (action: string) => {
    const { error } = await supabase.rpc("log_own_security_event", {
      _action: action,
      _target_table: "profiles",
    });
    if (error) console.warn("Falha ao registrar auditoria:", error.message);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data, error } = await supabase.functions.invoke("gdpr-export-user-data");
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      await logOwnEvent("gdpr_export_own_data");

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `meus-dados-${toLocalDateString(new Date())}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("Seus dados foram exportados.");
      announceSuccess("Seus dados foram exportados.");
    } catch (error) {
      toast.error("Erro ao exportar dados: " + (error instanceof Error ? error.message : "erro desconhecido"));
      announceError("Erro ao exportar dados");
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { data, error } = await supabase.functions.invoke("gdpr-delete-user");
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // A edge function ja grava a auditoria com service_role; esta chamada cobre a
      // falha daquela gravacao, pois a conta ainda existe neste instante.
      await logOwnEvent("gdpr_delete_own_account");

      toast.success("Sua conta foi excluída.");
      announceSuccess("Sua conta foi excluída.");
      await signOut();
      navigate("/auth");
    } catch (error) {
      toast.error("Erro ao excluir a conta: " + (error instanceof Error ? error.message : "erro desconhecido"));
      announceError("Erro ao excluir a conta");
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Baixar meus dados
          </CardTitle>
          <CardDescription>
            Direito de acesso (LGPD, art. 18, II). Gera um arquivo JSON com os dados que o sistema guarda sobre você.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleExport} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span className="ml-2">Baixar meus dados (JSON)</span>
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-card border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />
            Excluir minha conta
          </CardTitle>
          <CardDescription>
            Direito de eliminação (LGPD, art. 18, VI). Ação irreversível: acesso, perfil e dados vinculados são apagados.
            Registros que o sistema precisa manter por obrigação legal ou histórica podem permanecer sem identificação.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Antes de excluir, use "Baixar meus dados" caso queira guardar uma cópia. Não é possível desfazer.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="delete-confirmation">
              Para confirmar, digite seu e-mail: <code className="select-all">{user?.email ?? ""}</code>
            </Label>
            <Input
              id="delete-confirmation"
              type="email"
              autoComplete="off"
              value={confirmationText}
              onChange={(event) => setConfirmationText(event.target.value)}
              placeholder={user?.email ?? ""}
            />
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={!canConfirmDeletion || deleting}>
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                <span className="ml-2">Excluir minha conta permanentemente</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir a conta de {user?.email}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação é permanente e não pode ser desfeita. Você será desconectado imediatamente.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Excluindo..." : "Sim, excluir minha conta"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
