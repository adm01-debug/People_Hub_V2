/**
 * E481 — tela de atestados (autosserviço pelo celular).
 *
 * Cobre o que o colaborador vê e faz: rota dentro do AppLayout, aba da fila só
 * para quem revisa, bloqueios do formulário (sem arquivo / dias fora do limite /
 * tipo não aceito) e o envio bem-sucedido. Permissão e RLS ficam no banco
 * descartável (`supabase/migrations/20270108090000_medical_certificates.sql`).
 */
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import "@/test/mocks/supabase";
import "@/test/mocks/auth";
import { resetMockRoles, setMockRoles } from "@/test/mocks/auth";
import { supabaseMock } from "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import Atestados from "@/pages/Atestados";
import { SubmitCertificateForm } from "@/pages/atestados/MyCertificatesTab";

const originalFromImpl = supabaseMock.from.getMockImplementation();
const originalGetUser = supabaseMock.auth.getUser;

function makeFile(name: string, type: string, size = 4096): File {
  return new File([new Uint8Array(Math.min(size, 16))], name, { type });
}

function mockUploadOk() {
  const upload = vi.fn().mockResolvedValue({ data: { path: "x" }, error: null });
  const remove = vi.fn().mockResolvedValue({ data: [], error: null });
  const createSignedUrl = vi.fn().mockResolvedValue({ data: { signedUrl: "https://exemplo/atestado" }, error: null });
  vi.mocked(supabaseMock.storage.from).mockReturnValue({
    upload,
    getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
    createSignedUrl,
    remove,
  } as never);
  return { upload, remove };
}

beforeEach(() => {
  vi.clearAllMocks();
  resetMockRoles();
  supabaseMock.auth.getUser = vi.fn().mockResolvedValue({
    data: { user: { id: "test-user-id", email: "test@example.com" } },
    error: null,
  });
  vi.mocked(supabaseMock.from).mockImplementation(originalFromImpl!);
});

afterEach(() => {
  resetMockRoles();
  supabaseMock.auth.getUser = originalGetUser;
  vi.mocked(supabaseMock.from).mockImplementation(originalFromImpl!);
});

describe("E481 — tela /atestados", () => {
  it("colaborador vê a rota dentro do layout e o formulário, mas não a fila do DP", async () => {
    setMockRoles(["colaborador"]);
    renderWithProviders(<Atestados />, { route: "/atestados" });

    expect(await screen.findByRole("heading", { name: "Atestados", level: 1 })).toBeTruthy();
    expect(document.querySelector("aside")).toBeTruthy();
    expect(document.querySelector("#app-sidebar-nav")).toBeTruthy();
    expect(document.querySelector("main#main-content")).toBeTruthy();

    expect(screen.getByRole("tab", { name: "Meus atestados" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: /Fila do DP/i })).toBeNull();
    expect(screen.getAllByText("Enviar atestado").length).toBeGreaterThan(0);
    expect((screen.getByLabelText("Foto ou PDF do atestado") as HTMLInputElement).getAttribute("capture")).toBe(
      "environment",
    );
    expect(await screen.findByText("Você ainda não enviou nenhum atestado.")).toBeTruthy();
  });

  it.each([["gestor"], ["admin"]] as const)("perfil %s vê a aba Fila do DP", async (role) => {
    setMockRoles([role]);
    renderWithProviders(<Atestados />, { route: "/atestados" });

    expect(await screen.findByRole("tab", { name: /Fila do DP/i })).toBeTruthy();
  });

  it("sem atestados, a lista mostra o estado vazio com mensagem clara", async () => {
    setMockRoles(["colaborador"]);
    renderWithProviders(<Atestados />, { route: "/atestados" });

    expect(await screen.findByText("Você ainda não enviou nenhum atestado.")).toBeTruthy();
    expect(screen.queryByText("Não foi possível carregar seus atestados.")).toBeNull();
  });
});

describe("E481 — formulário de envio (celular)", () => {
  it("sem arquivo: bloqueia, aponta o que falta e não grava nada", async () => {
    const { upload } = mockUploadOk();
    const onSubmitted = vi.fn();
    renderWithProviders(<SubmitCertificateForm onSubmitted={onSubmitted} />, { route: "/atestados" });

    fireEvent.click(screen.getByRole("button", { name: /Enviar atestado/i }));

    expect(await screen.findByText("Anexe a foto ou o PDF do atestado.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Enviar novamente/i })).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
    expect(onSubmitted).not.toHaveBeenCalled();
  });

  it.each(["0", "366", "1.5"])("dias de afastamento inválidos (%s) são recusados antes do envio", async (dias) => {
    const { upload } = mockUploadOk();
    renderWithProviders(<SubmitCertificateForm onSubmitted={vi.fn()} />, { route: "/atestados" });

    fireEvent.change(screen.getByLabelText("Dias de afastamento"), { target: { value: dias } });
    fireEvent.change(screen.getByLabelText("Foto ou PDF do atestado"), {
      target: { files: [makeFile("atestado.pdf", "application/pdf")] },
    });
    fireEvent.click(screen.getByRole("button", { name: /Enviar atestado/i }));

    expect(await screen.findByText("Informe de 1 a 365 dias de afastamento.")).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("prompt de data vazio é recusado com orientação", async () => {
    mockUploadOk();
    renderWithProviders(<SubmitCertificateForm onSubmitted={vi.fn()} />, { route: "/atestados" });

    fireEvent.change(screen.getByLabelText("Primeiro dia"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar atestado/i }));

    expect(await screen.findByText("Informe o primeiro dia do afastamento.")).toBeTruthy();
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("tipo de arquivo não aceito é recusado na hora, com motivo", async () => {
    mockUploadOk();
    renderWithProviders(<SubmitCertificateForm onSubmitted={vi.fn()} />, { route: "/atestados" });

    fireEvent.change(screen.getByLabelText("Foto ou PDF do atestado"), {
      target: { files: [makeFile("planilha.xlsx", "application/vnd.ms-excel")] },
    });

    expect(
      await screen.findByText("Formato não aceito. Envie foto (JPG, PNG, WEBP) ou PDF."),
    ).toBeTruthy();
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("falha de armazenamento mostra mensagem clara, não grava registro e permite tentar de novo", async () => {
    const upload = vi.fn().mockResolvedValue({ data: null, error: { message: "network" } });
    vi.mocked(supabaseMock.storage.from).mockReturnValue({
      upload,
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
      createSignedUrl: vi.fn(),
      remove: vi.fn(),
    } as never);
    const onSubmitted = vi.fn();
    renderWithProviders(<SubmitCertificateForm onSubmitted={onSubmitted} />, { route: "/atestados" });

    fireEvent.change(screen.getByLabelText("Foto ou PDF do atestado"), {
      target: { files: [makeFile("foto.jpg", "image/jpeg")] },
    });
    fireEvent.click(screen.getByRole("button", { name: /Enviar atestado/i }));

    expect(
      await screen.findByText(
        "Não foi possível enviar o arquivo. Verifique a conexão e toque em Enviar novamente.",
      ),
    ).toBeTruthy();
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
    expect(onSubmitted).not.toHaveBeenCalled();
    const retry = screen.getByRole("button", { name: /Enviar novamente/i });
    expect((retry as HTMLButtonElement).disabled).toBe(false);
  });

  it("envio normal: sobe o arquivo, grava pelo RPC, avisa o colaborador e doa o formulário", async () => {
    const { upload, remove } = mockUploadOk();
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({ data: "novo-id", error: null } as never);
    const onSubmitted = vi.fn();
    renderWithProviders(<SubmitCertificateForm onSubmitted={onSubmitted} />, { route: "/atestados" });

    fireEvent.change(screen.getByLabelText("Dias de afastamento"), { target: { value: "3" } });
    fireEvent.click(await screen.findByText(/Dados do documento \(opcional\)/i));
    fireEvent.change(screen.getByLabelText("CID"), { target: { value: "j06" } });
    fireEvent.change(screen.getByLabelText("Foto ou PDF do atestado"), {
      target: { files: [makeFile("foto.jpg", "image/jpeg")] },
    });
    expect(await screen.findByText(/foto\.jpg/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Enviar atestado/i }));

    await waitFor(() => expect(onSubmitted).toHaveBeenCalledTimes(1));
    expect(upload).toHaveBeenCalledTimes(1);
    const [bucket] = vi.mocked(supabaseMock.storage.from).mock.calls.at(-1) as [string];
    expect(bucket).toBe("atestados");
    expect(supabaseMock.rpc).toHaveBeenCalledWith(
      "submit_medical_certificate",
      expect.objectContaining({
        _tipo: "medico",
        _dias_afastamento: 3,
        _cid: "J06",
        _idempotency_key: expect.any(String),
      }),
    );
    expect(remove).not.toHaveBeenCalled();
    // Campos resetados para o próximo envio.
    expect((screen.getByLabelText("Dias de afastamento") as HTMLInputElement).value).toBe("1");
  });

  it("erro do RPC apaga o arquivo órfão e deixa o colaborador tentar de novo", async () => {
    const { upload, remove } = mockUploadOk();
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "duplicate key value violates unique constraint" },
    } as never);
    const onSubmitted = vi.fn();
    renderWithProviders(<SubmitCertificateForm onSubmitted={onSubmitted} />, { route: "/atestados" });

    fireEvent.change(screen.getByLabelText("Foto ou PDF do atestado"), {
      target: { files: [makeFile("atestado.pdf", "application/pdf")] },
    });
    fireEvent.click(screen.getByRole("button", { name: /Enviar atestado/i }));

    expect(await screen.findByText("Este atestado já foi enviado.")).toBeTruthy();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(onSubmitted).not.toHaveBeenCalled();
    const alert = screen.getByRole("alert");
    expect(within(alert).getByText("Este atestado já foi enviado.")).toBeTruthy();
  });
});
