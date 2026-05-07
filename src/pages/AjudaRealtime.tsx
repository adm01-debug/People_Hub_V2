import { Link } from "react-router-dom";
import { ArrowLeft, Wifi, RefreshCw, ShieldAlert, HelpCircle } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { forceReconnectAll } from "@/lib/realtime";
import { toast } from "sonner";

export default function AjudaRealtime() {
  const handleReconnect = () => {
    const n = forceReconnectAll();
    toast.info(
      n > 0
        ? `Reconexão forçada em ${n} canal${n > 1 ? "is" : ""}…`
        : "Nenhum canal ativo para reconectar.",
      { duration: 3000 },
    );
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6 animate-fade-in">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="hover:bg-muted/50 transition-colors">
            <Link to="/status">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar ao Monitor
            </Link>
          </Button>
          <div className="h-4 w-px bg-border hidden sm:block" />
          <Badge variant="secondary" className="hidden sm:inline-flex">Manual de Diagnóstico</Badge>
        </div>

        <header className="space-y-2">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <HelpCircle className="h-6 w-6 text-primary" />
            Resolver problemas de conexão em tempo real
          </h1>
          <p className="text-muted-foreground">
            Esta página explica o que significa o aviso de "Conexão instável" e
            quais passos seguir para restabelecer o canal de tempo real.
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Wifi className="h-5 w-5" />
              O que é a conexão em tempo real?
            </CardTitle>
            <CardDescription>
              O app mantém canais permanentes para receber atualizações
              instantâneas (notificações, feedbacks, OKRs, 1:1s, etc.) sem
              precisar recarregar a página.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Quando algum canal falha mais de 3 vezes seguidas, exibimos um
            aviso de instabilidade. O sistema tenta reconectar sozinho com
            backoff exponencial — na maioria das vezes não é preciso fazer
            nada.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <RefreshCw className="h-5 w-5" />
              Passos rápidos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <ol className="list-decimal space-y-3 pl-5">
              <li>
                <strong>Aguarde alguns segundos.</strong> O app reconecta
                automaticamente com intervalos crescentes (até ~30s entre
                tentativas).
              </li>
              <li>
                <strong>Verifique sua rede.</strong> Wi-Fi instável, VPN ou
                proxy corporativo podem bloquear conexões WebSocket. Tente
                desativar a VPN temporariamente.
              </li>
              <li>
                <strong>Reconecte manualmente.</strong> Use o botão abaixo (ou
                o botão "Reconectar agora" no toast) para forçar nova
                tentativa imediata.
                <div className="mt-2">
                  <Button size="sm" onClick={handleReconnect}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Reconectar agora
                  </Button>
                </div>
              </li>
              <li>
                <strong>Inspecione os canais.</strong> Vá até a página de{" "}
                <Link to="/status" className="font-medium text-primary underline">
                  Status
                </Link>{" "}
                para ver o estado de cada canal e o histórico recente.
              </li>
              <li>
                <strong>Recarregue a página</strong> (Ctrl/Cmd + R) caso o
                problema persista após reconexões manuais.
              </li>
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldAlert className="h-5 w-5" />
              Causas comuns
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-foreground">CHANNEL_ERROR</strong>:
                falha no handshake — geralmente rede instável, firewall ou
                token expirado. Faça logout/login se persistir.
              </li>
              <li>
                <strong className="text-foreground">TIMED_OUT</strong>: o
                servidor não respondeu a tempo — comum em conexões móveis ou
                após o computador acordar do sleep.
              </li>
              <li>
                <strong className="text-foreground">CLOSED</strong>: o canal
                foi encerrado de forma esperada (logout, troca de página).
                Não requer ação.
              </li>
            </ul>
            <Separator />
            <p>
              Se o problema persistir por mais de 10 minutos mesmo com rede
              estável, contate o suporte com um print da página de Status.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
