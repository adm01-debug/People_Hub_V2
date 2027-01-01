import { useState, useEffect } from "react";
import { Shield, Smartphone, Loader2, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";

export function SecurityTab() {
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");

  useEffect(() => {
    checkMfaStatus();
  }, []);

  const checkMfaStatus = async () => {
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      const totpFactor = data.all.find(f => f.factor_type === 'totp' && f.status === 'verified');
      setMfaEnabled(!!totpFactor);
    } catch (error) {
      console.error("Erro ao verificar MFA:", error);
    } finally {
      setLoading(false);
    }
  };

  const startEnrollment = async () => {
    setEnrolling(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
      if (error) throw error;
      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setCode("");
    } catch (error) {
      toast.error("Erro ao iniciar MFA: " + (error instanceof Error ? error.message : "erro desconhecido"));
      announceError("Erro ao iniciar MFA");
    } finally {
      setEnrolling(false);
    }
  };

  const confirmEnrollment = async () => {
    if (!factorId) return;
    setVerifying(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
      if (error) throw error;
      toast.success("MFA ativado com sucesso.");
      announceSuccess("MFA ativado com sucesso.");
      resetEnrollment();
      await checkMfaStatus();
    } catch (error) {
      toast.error("Código inválido: " + (error instanceof Error ? error.message : "erro desconhecido"));
      announceError("Código inválido");
    } finally {
      setVerifying(false);
    }
  };

  const cancelEnrollment = async () => {
    if (factorId) {
      await supabase.auth.mfa.unenroll({ factorId }).catch(() => undefined);
    }
    resetEnrollment();
  };

  const resetEnrollment = () => {
    setFactorId(null);
    setQrCode(null);
    setSecret(null);
    setCode("");
  };

  if (loading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Segurança da Conta
        </CardTitle>
        <CardDescription>Gerencie a proteção adicional da sua conta.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-start justify-between p-4 rounded-lg border bg-card hover:bg-muted/5 transition-all">
          <div className="flex gap-4">
            <div className="p-2 rounded-full bg-primary/10 h-fit">
              <Smartphone className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-sm">Autenticação de Dois Fatores (MFA)</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Adicione uma camada extra de segurança usando um aplicativo autenticador (Google Authenticator, Authy, etc).
              </p>
              {mfaEnabled && (
                <div className="flex items-center gap-1 text-success text-xs font-bold pt-1">
                  <CheckCircle2 className="h-3 w-3" />
                  ATIVADO
                </div>
              )}
            </div>
          </div>
          {!factorId && (
            <Button 
              variant={mfaEnabled ? "outline" : "default"}
              onClick={startEnrollment}
              disabled={enrolling || mfaEnabled}
            >
              {enrolling ? <Loader2 className="h-4 w-4 animate-spin" /> : mfaEnabled ? "Configurado" : "Ativar MFA"}
            </Button>
          )}
        </div>

        {factorId && (
          <div className="space-y-3 rounded-lg border p-4">
            <p className="text-sm font-medium">1. Escaneie o QR Code no seu aplicativo autenticador</p>
            {qrCode && (
              <img
                src={qrCode}
                alt="QR Code para configurar o autenticador"
                className="h-44 w-44 rounded border bg-background p-2"
              />
            )}
            {secret && (
              <p className="text-xs text-muted-foreground">
                Ou digite manualmente a chave: <code className="select-all">{secret}</code>
              </p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="mfa-code">2. Informe o código de 6 dígitos</Label>
              <Input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={confirmEnrollment} disabled={verifying || code.length !== 6}>
                {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirmar"}
              </Button>
              <Button variant="ghost" onClick={cancelEnrollment} disabled={verifying}>
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
