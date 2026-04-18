import { useMemo } from "react";
import { MessageSquare, Send, Star, ThumbsUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLayout } from "@/components/layout";
import { useFeedbacks } from "@/hooks/useFeedbacks";
import { useAuth } from "@/hooks/useAuth";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";
import { FeedbackCard } from "@/components/feedback/FeedbackCard";
import { FeedbackCharts } from "@/components/charts";

function StatCard({
  icon: Icon,
  iconBg,
  iconColor,
  value,
  label,
}: {
  icon: typeof ThumbsUp;
  iconBg: string;
  iconColor: string;
  value: string | number;
  label: string;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-2 rounded-lg ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function FeedList({ filter }: { filter: "all" | "received" | "sent" }) {
  const { feedbacks, loading, toggleReaction } = useFeedbacks(filter);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    );
  }

  if (feedbacks.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>Nenhum feedback por aqui ainda.</p>
        <p className="text-sm mt-1">Use o formulário ao lado para enviar o primeiro!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedbacks.map((fb) => (
        <FeedbackCard key={fb.id} feedback={fb} onReact={toggleReaction} />
      ))}
    </div>
  );
}

export default function Feedback() {
  const { user } = useAuth();
  const { feedbacks: allFeedbacks } = useFeedbacks("all");

  const stats = useMemo(() => {
    const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const thisMonth = allFeedbacks.filter((f) => new Date(f.created_at).getTime() >= monthAgo);
    const sentByMe = allFeedbacks.filter((f) => f.from_id === user?.id);
    const receivedByMe = allFeedbacks.filter((f) => f.to_id === user?.id);
    const praises = thisMonth.filter((f) => f.type === "praise").length;
    const praisePct = thisMonth.length ? Math.round((praises / thisMonth.length) * 100) : 0;
    return {
      monthCount: thisMonth.length,
      sent: sentByMe.length,
      received: receivedByMe.length,
      praisePct,
    };
  }, [allFeedbacks, user]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Feedback</h1>
            <p className="text-muted-foreground">
              Envie e receba feedbacks contínuos para o desenvolvimento da equipe
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <StatCard icon={ThumbsUp} iconBg="bg-success/15" iconColor="text-success" value={stats.monthCount} label="Feedbacks no Mês" />
          <StatCard icon={Send} iconBg="bg-primary/15" iconColor="text-primary" value={stats.sent} label="Enviados por Você" />
          <StatCard icon={MessageSquare} iconBg="bg-info/15" iconColor="text-info" value={stats.received} label="Recebidos por Você" />
          <StatCard icon={Star} iconBg="bg-warning/15" iconColor="text-warning" value={`${stats.praisePct}%`} label="Elogios no Mês" />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="shadow-card lg:col-span-1 h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                Enviar Feedback
              </CardTitle>
              <CardDescription>Compartilhe seu feedback com um colega</CardDescription>
            </CardHeader>
            <CardContent>
              <FeedbackForm />
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            <Tabs defaultValue="all" className="space-y-4">
              <TabsList className="bg-muted/50">
                <TabsTrigger value="all">Feed</TabsTrigger>
                <TabsTrigger value="received">Recebidos</TabsTrigger>
                <TabsTrigger value="sent">Enviados</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-0">
                <FeedList filter="all" />
              </TabsContent>
              <TabsContent value="received" className="mt-0">
                <FeedList filter="received" />
              </TabsContent>
              <TabsContent value="sent" className="mt-0">
                <FeedList filter="sent" />
              </TabsContent>
              <TabsContent value="analytics" className="mt-0">
                <FeedbackCharts feedbacks={allFeedbacks} userId={user?.id} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
