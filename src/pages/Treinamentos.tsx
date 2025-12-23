import { 
  GraduationCap, 
  Plus, 
  Play,
  Clock,
  Award,
  BookOpen,
  Video,
  FileText,
  Users,
  Star,
  ChevronRight
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AppLayout } from "@/components/layout";

const courses = [
  { id: 1, title: "Liderança para Gestores", type: "Curso", duration: "8h", enrolled: 45, rating: 4.8, image: "🎯" },
  { id: 2, title: "Comunicação Assertiva", type: "Workshop", duration: "4h", enrolled: 32, rating: 4.6, image: "💬" },
  { id: 3, title: "Gestão de Tempo", type: "Curso", duration: "6h", enrolled: 28, rating: 4.5, image: "⏰" },
  { id: 4, title: "Feedback Efetivo", type: "Trilha", duration: "12h", enrolled: 56, rating: 4.9, image: "🎓" },
];

const stats = [
  { label: "Cursos Disponíveis", value: 48, icon: BookOpen },
  { label: "Horas de Conteúdo", value: 320, icon: Clock },
  { label: "Colaboradores Ativos", value: 189, icon: Users },
  { label: "Certificados Emitidos", value: 342, icon: Award },
];

export default function Treinamentos() {
  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Treinamentos</h1>
            <p className="text-muted-foreground">Cursos e trilhas de aprendizado para desenvolvimento</p>
          </div>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Novo Curso
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.label} className="shadow-card">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary-light">
                  <stat.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Catálogo de Cursos</CardTitle>
            <CardDescription>Explore os cursos disponíveis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {courses.map((course) => (
                <Card key={course.id} className="border hover:border-primary transition-colors cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="text-4xl">{course.image}</div>
                      <div className="flex-1">
                        <h3 className="font-semibold">{course.title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">{course.type}</Badge>
                          <span className="text-sm text-muted-foreground">{course.duration}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {course.enrolled}
                          </span>
                          <span className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-warning" />
                            {course.rating}
                          </span>
                        </div>
                      </div>
                      <Button size="sm">
                        <Play className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
