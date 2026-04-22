import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { createNotification, useNotifications } from "@/hooks/useNotifications";
import { toast } from "sonner";

/**
 * Demo isolada: envia uma "notificação de feedback" do usuário logado (A)
 * para si mesmo (B) e mostra, lado a lado, o estado da caixa de entrada
 * de B em tempo real. Uma região aria-live local também espelha o
 * último anúncio capturado para validação visual.
 *
 * Por que enviar para si mesmo? RLS só permite SELECT em notifications
 * onde user_id = auth.uid(). Para validar o fluxo realtime → live region
 * sem alternar contas, A e B coincidem na mesma sessão.
 */
export default function DemoFeedbackAnnounce() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Demo · Feedback A→B com aria-live";
    return () => {
      document.title = prev;
    };
  }, []);
  const { user } = useAuth();
  const { notifications, unreadCount } = useNotifications({ limit: 10 });
  const [title, setTitle] = useState("Feedback de demo");
  const [message, setMessage] = useState("Você recebeu um feedback construtivo.");
  const [sending, setSending] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState<string>("");

  // Espelha o aria-live assertive global em uma região visível para QA
  useEffect(() => {
    const el = document.querySelector<HTMLDivElement>('div[role="alert"][aria-live="assertive"]');
    if (!el) return;
    const observer = new MutationObserver(() => {
      const text = el.textContent?.trim();
      if (text) setLastAnnouncement(text);
    });
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const handleSend = async () => {
    if (!user) {
      toast.error("Faça login para usar a demo.");
      return;
    }
    setSending(true);
    try {
      await createNotification({
        userId: user.id,
        type: "feedback",
        title: title.trim() || "Feedback de demo",
        message: message.trim() || null,
        link: "/demo/feedback-announce",
      });
      toast.success("Notificação enviada");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Demo · Feedback A→B com aria-live</title>
        <meta
          name="description"
          content="Página de demonstração para validar anúncios aria-live ao enviar feedback entre usuários."
        />
        <link rel="canonical" href="/demo/feedback-announce" />
      </Helmet>

      <main className="container mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Demo: Feedback A → B</h1>
          <p className="text-muted-foreground mt-2">
            Valide o fluxo realtime e o anúncio aria-live "Nova notificação: …" sem
            navegar pelos fluxos completos do app.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Painel A — emissor */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Painel A <Badge variant="secondary">Emissor</Badge>
              </CardTitle>
              <CardDescription>
                Envia uma notificação do tipo <code>feedback</code> via{" "}
                <code>notify_user</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="demo-title" className="text-sm font-medium">
                  Título
                </label>
                <Input
                  id="demo-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="demo-message" className="text-sm font-medium">
                  Mensagem
                </label>
                <Textarea
                  id="demo-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  rows={4}
                />
              </div>
              <Button onClick={handleSend} disabled={sending || !user} className="w-full">
                {sending ? "Enviando…" : "Enviar feedback para B"}
              </Button>
              {!user && (
                <p className="text-sm text-destructive">
                  Faça login para habilitar o envio.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Painel B — receptor */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Painel B <Badge>Receptor</Badge>
                {unreadCount > 0 && (
                  <Badge variant="destructive" className="ml-auto">
                    {unreadCount} não lida{unreadCount === 1 ? "" : "s"}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Caixa de entrada em tempo real. O anúncio aria-live é capturado
                abaixo para validação visual.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="rounded-md border bg-muted/30 p-3 text-sm"
                aria-label="Último anúncio capturado da live region"
              >
                <div className="text-xs uppercase tracking-wide text-muted-foreground">
                  Último anúncio aria-live
                </div>
                <div className="font-mono mt-1 min-h-[1.5rem]">
                  {lastAnnouncement || <span className="text-muted-foreground">—</span>}
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <h2 className="text-sm font-medium">Notificações recentes</h2>
                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma notificação ainda.</p>
                ) : (
                  <ul className="space-y-2 max-h-80 overflow-auto">
                    {notifications.map((n) => (
                      <li
                        key={n.id}
                        className={`rounded-md border p-3 text-sm ${
                          n.read ? "opacity-60" : "bg-card"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{n.type}</Badge>
                          <span className="font-medium">{n.title}</span>
                        </div>
                        {n.message && (
                          <p className="mt-1 text-muted-foreground">{n.message}</p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {new Date(n.created_at).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <section className="mt-8 rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
          <h2 className="text-sm font-semibold text-foreground mb-2">
            Como validar com leitor de tela
          </h2>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Ative NVDA, JAWS ou VoiceOver.</li>
            <li>Clique em "Enviar feedback para B".</li>
            <li>
              Confirme que o leitor anuncia exatamente:{" "}
              <code>"Nova notificação: {title || "…"}"</code>.
            </li>
            <li>
              O bloco "Último anúncio aria-live" acima espelha o conteúdo da
              região <code>role="alert"</code> para QA visual.
            </li>
          </ol>
        </section>
      </main>
    </>
  );
}
