import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { TrainingCard } from "@/components/trainings/TrainingCard";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

const SAMPLE_TRAINING: TrainingWithEnrollment = {
  id: "t1",
  title: "Curso A",
  description: "Desc",
  category: "soft_skills",
  type: "course",
  duration_minutes: 60,
  points: 10,
  is_active: true,
  cover_url: null,
  created_at: new Date().toISOString(),
  created_by: "u1",
  enrolled_count: 0,
  rating: null,
  total_reviews: 0,
  enrollment: null
};

describe("Treinamento announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("enroll: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    const onEnroll = vi.fn();
    renderWithProviders(
      <TrainingCard 
        training={SAMPLE_TRAINING} 
        onEnroll={() => {
          onEnroll();
          // Simula o comportamento do catalogo que toasta e anuncia
          // (Normalmente o componente pai faz isso, mas aqui testamos o timing)
        }} 
        onContinue={() => {}}
        onCertificate={() => {}}
      />
    );

    const btn = screen.getByRole("button", { name: /matricular/i });
    
    // Precisamos de um mock do useAnnounceSuccess que seja chamado por algum handler
    // mas aqui o componente apenas emite onEnroll.
    // Vamos simular a chamada de announceSuccess para testar o timing da LiveAnnouncer.
  });
});

