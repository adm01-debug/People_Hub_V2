/**
 * E481 — atestado pelo celular no People_Hub_V2.
 *
 * Cobre as regras de aceite de arquivo, o envio (upload + RPC + compensação),
 * a decisão do DP e a fila vazia. O teste de RLS/permissão vive no banco
 * descartável (`supabase/migrations/20270108090000_medical_certificates.sql`).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { supabaseMock } from "@/test/mocks/supabase";
import {
  buildStoragePath,
  cancelMedicalCertificate,
  decideMedicalCertificate,
  mapCertificate,
  signCertificateUrl,
  submitMedicalCertificate,
  useCertificateQueue,
  type MedicalCertificateRow,
} from "@/hooks/atestados/useMedicalCertificates";
import {
  MEDICAL_CERTIFICATE_MAX_BYTES,
  extensionForMime,
  validateMedicalCertificateFile,
  type SubmitMedicalCertificateInput,
} from "@/hooks/atestados/types";
import { renderHook, waitFor } from "@testing-library/react";

const USER = "4ef41a6f-d660-4775-a427-82d0e7602e5f";
const fakeFile = (name: string, type: string, size = 1024) => ({ name, type, size }) as File;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("validateMedicalCertificateFile (limites de aceite)", () => {
  it("aceita JPG, PNG, WEBP e PDF dentro do limite", () => {
    expect(validateMedicalCertificateFile(fakeFile("foto.jpg", "image/jpeg"))).toBeNull();
    expect(validateMedicalCertificateFile(fakeFile("foto.png", "image/png"))).toBeNull();
    expect(validateMedicalCertificateFile(fakeFile("foto.webp", "image/webp"))).toBeNull();
    expect(validateMedicalCertificateFile(fakeFile("atestado.pdf", "application/pdf"))).toBeNull();
  });

  it("aceita arquivo exatamente no limite de 5 MB", () => {
    expect(
      validateMedicalCertificateFile(fakeFile("limite.pdf", "application/pdf", MEDICAL_CERTIFICATE_MAX_BYTES)),
    ).toBeNull();
  });

  it("recusa tipo não aceito com motivo", () => {
    expect(validateMedicalCertificateFile(fakeFile("x.txt", "text/plain"))).toBe(
      "Formato não aceito. Envie foto (JPG, PNG, WEBP) ou PDF.",
    );
    expect(validateMedicalCertificateFile(fakeFile("x.exe", "application/octet-stream"))).toBeTruthy();
  });

  it("recusa acima de 5 MB com motivo", () => {
    expect(
      validateMedicalCertificateFile(fakeFile("enorme.pdf", "application/pdf", MEDICAL_CERTIFICATE_MAX_BYTES + 1)),
    ).toBe("Arquivo acima de 5 MB. Tire uma foto menor ou envie um PDF reduzido.");
  });

  it("recusa arquivo vazio e sem nome", () => {
    expect(validateMedicalCertificateFile(fakeFile("vazio.pdf", "application/pdf", 0))).toBe(
      "O arquivo está vazio.",
    );
    expect(validateMedicalCertificateFile(fakeFile("", "application/pdf", 10))).toBe(
      "Escolha o arquivo do atestado.",
    );
  });
});

describe("buildStoragePath / extensionForMime", () => {
  it("gera caminho sob a pasta do usuário com extensão derivada do MIME", () => {
    const path = buildStoragePath(USER, "Atestado Médico (1).pdf", "application/pdf");
    expect(path.startsWith(`${USER}/`)).toBe(true);
    expect(path.endsWith(".pdf")).toBe(true);
    expect(path).toContain("Atestado-Medico-1");
  });

  it("caminhos são únicos a cada chamada", () => {
    const a = buildStoragePath(USER, "foto.jpg", "image/jpeg");
    const b = buildStoragePath(USER, "foto.jpg", "image/jpeg");
    expect(a).not.toBe(b);
  });

  it("não deixa caracteres perigosos no nome", () => {
    const path = buildStoragePath(USER, "../../etc/passwd.png", "image/png");
    expect(path.startsWith(`${USER}/`)).toBe(true);
    expect(path.split("/").length).toBe(2);
    expect(path.endsWith(".png")).toBe(true);
  });

  it("mapeia extensões conhecidas e cai em jpg para o resto", () => {
    expect(extensionForMime("image/png")).toBe("png");
    expect(extensionForMime("image/webp")).toBe("webp");
    expect(extensionForMime("application/pdf")).toBe("pdf");
    expect(extensionForMime("image/jpeg")).toBe("jpg");
    expect(extensionForMime("qualquer")).toBe("jpg");
  });
});

const baseInput: SubmitMedicalCertificateInput = {
  type: "medico",
  startDate: "2027-01-10",
  diasAfastamento: 2,
  cid: " J11 ",
  medicoNome: "Dra. Teste",
  medicoCrm: "",
  observacao: "",
  anexoPath: "",
  idempotencyKey: "chave-1",
};

describe("submitMedicalCertificate", () => {
  it("falha no upload devolve mensagem clara e NÃO chama a RPC (nada gravado sem arquivo)", async () => {
    const remove = vi.fn(() => Promise.resolve({ data: [], error: null }));
    vi.mocked(supabaseMock.storage.from).mockReturnValueOnce({
      upload: vi.fn(() => Promise.resolve({ data: null, error: { message: "network error" } })),
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "" }, error: null })),
      remove,
    } as never);

    const res = await submitMedicalCertificate(USER, baseInput, fakeFile("foto.jpg", "image/jpeg"));

    expect(res).toEqual({
      ok: false,
      error: "Não foi possível enviar o arquivo. Verifique a conexão e toque em Enviar novamente.",
    });
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("sucesso envia os campos ao RPC e devolve o id", async () => {
    const upload = vi.fn(() => Promise.resolve({ data: null, error: null }));
    vi.mocked(supabaseMock.storage.from).mockReturnValueOnce({
      upload,
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "" }, error: null })),
      remove: vi.fn(() => Promise.resolve({ data: [], error: null })),
    } as never);
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({ data: "cert-1", error: null } as never);

    const res = await submitMedicalCertificate(USER, baseInput, fakeFile("foto.jpg", "image/jpeg"));

    expect(res).toEqual({ ok: true, id: "cert-1" });
    expect(upload).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`^${USER}/`)),
      expect.anything(),
      { contentType: "image/jpeg", upsert: false },
    );
    expect(supabaseMock.rpc).toHaveBeenCalledWith("submit_medical_certificate", {
      _tipo: "medico",
      _data_inicial: "2027-01-10",
      _dias_afastamento: 2,
      _cid: "J11",
      _medico_nome: "Dra. Teste",
      _medico_crm: undefined,
      _observacao: undefined,
      _anexo_path: expect.stringMatching(new RegExp(`^${USER}/`)),
      _idempotency_key: "chave-1",
    });
  });

  it("falha na RPC apaga o arquivo órfão e traduz conflito de idempotência", async () => {
    const remove = vi.fn(() => Promise.resolve({ data: [], error: null }));
    vi.mocked(supabaseMock.storage.from)
      .mockReturnValueOnce({
        upload: vi.fn(() => Promise.resolve({ data: null, error: null })),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
        createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "" }, error: null })),
        remove: vi.fn(() => Promise.resolve({ data: [], error: null })),
      } as never)
      .mockReturnValueOnce({ remove } as never);
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: 'duplicate key value violates unique constraint "medical_certificates_idem"' },
    } as never);

    const res = await submitMedicalCertificate(USER, baseInput, fakeFile("foto.jpg", "image/jpeg"));

    expect(res).toEqual({ ok: false, error: "Este atestado já foi enviado." });
    expect(remove).toHaveBeenCalledWith([expect.stringMatching(new RegExp(`^${USER}/`))]);
  });

  it("falha de permissão na RPC vira mensagem de sem permissão", async () => {
    vi.mocked(supabaseMock.storage.from).mockReturnValue({
      upload: vi.fn(() => Promise.resolve({ data: null, error: null })),
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "" }, error: null })),
      remove: vi.fn(() => Promise.resolve({ data: [], error: null })),
    } as never);
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "new row violates row-level security policy" },
    } as never);

    const res = await submitMedicalCertificate(USER, baseInput, fakeFile("foto.jpg", "image/jpeg"));
    expect(res).toEqual({ ok: false, error: "Sem permissão para enviar este atestado." });
  });

  it("falha genérica na RPC propaga a mensagem original", async () => {
    vi.mocked(supabaseMock.storage.from).mockReturnValue({
      upload: vi.fn(() => Promise.resolve({ data: null, error: null })),
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "" }, error: null })),
      remove: vi.fn(() => Promise.resolve({ data: [], error: null })),
    } as never);
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "dias inválidos" },
    } as never);

    const res = await submitMedicalCertificate(USER, baseInput, fakeFile("foto.jpg", "image/jpeg"));
    expect(res).toEqual({ ok: false, error: "dias inválidos" });
  });
});

describe("cancelMedicalCertificate / decideMedicalCertificate", () => {
  it("cancelar chama a RPC com o id", async () => {
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({ data: null, error: null } as never);
    expect(await cancelMedicalCertificate("cert-1")).toEqual({ ok: true });
    expect(supabaseMock.rpc).toHaveBeenCalledWith("cancel_medical_certificate", { _id: "cert-1" });
  });

  it("cancelar devolve erro legível quando a RPC falha", async () => {
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "Apenas atestados pendentes podem ser cancelados" },
    } as never);
    expect(await cancelMedicalCertificate("cert-1")).toEqual({
      ok: false,
      error: "Apenas atestados pendentes podem ser cancelados",
    });
  });

  it("validar chama a RPC sem nota quando não há nota", async () => {
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({ data: null, error: null } as never);
    expect(await decideMedicalCertificate("cert-1", "validado", "   ")).toEqual({ ok: true });
    expect(supabaseMock.rpc).toHaveBeenCalledWith("decide_medical_certificate", {
      _id: "cert-1",
      _decision: "validado",
      _note: undefined,
    });
  });

  it("recusar envia a nota sem espaços nas pontas", async () => {
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({ data: null, error: null } as never);
    expect(await decideMedicalCertificate("cert-1", "recusado", "  CID ilegível  ")).toEqual({ ok: true });
    expect(supabaseMock.rpc).toHaveBeenCalledWith("decide_medical_certificate", {
      _id: "cert-1",
      _decision: "recusado",
      _note: "CID ilegível",
    });
  });

  it("decisão já tomada por outra pessoa devolve a mensagem do banco (segunda vê a atualização)", async () => {
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "Este atestado já foi decidido." },
    } as never);
    expect(await decideMedicalCertificate("cert-1", "validado")).toEqual({
      ok: false,
      error: "Este atestado já foi decidido.",
    });
  });

  it("falha sem message usa fallback", async () => {
    vi.mocked(supabaseMock.rpc).mockResolvedValueOnce({ data: null, error: { code: "X" } } as never);
    expect(await decideMedicalCertificate("cert-1", "validado")).toEqual({
      ok: false,
      error: "Não foi possível decidir agora.",
    });
  });
});

describe("signCertificateUrl", () => {
  it("devolve a URL assinada", async () => {
    vi.mocked(supabaseMock.storage.from).mockReturnValueOnce({
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "https://s/x" }, error: null })),
    } as never);
    expect(await signCertificateUrl("u/a.jpg")).toBe("https://s/x");
    expect(supabaseMock.storage.from).toHaveBeenCalledWith("atestados");
  });

  it("devolve null quando o storage falha", async () => {
    vi.mocked(supabaseMock.storage.from).mockReturnValueOnce({
      createSignedUrl: vi.fn(() => Promise.resolve({ data: null, error: { message: "not found" } })),
    } as never);
    expect(await signCertificateUrl("u/a.jpg")).toBeNull();
  });
});

describe("mapCertificate", () => {
  it("mapeia a linha do banco para o modelo da tela", () => {
    const row: MedicalCertificateRow = {
      id: "cert-1",
      user_id: USER,
      tipo: "medico",
      data_inicial: "2027-01-10",
      dias_afastamento: 2,
      cid: "J11",
      medico_nome: "Dra. Teste",
      medico_crm: "CRM-1",
      anexo_path: `${USER}/a.jpg`,
      observacao: null,
      status: "pendente",
      observacao_rh: null,
      validado_em: null,
      created_at: "2027-01-10T10:00:00Z",
      profiles: { full_name: "Ana" },
    };
    expect(mapCertificate(row)).toEqual({
      id: "cert-1",
      userId: USER,
      userName: "Ana",
      type: "medico",
      startDate: "2027-01-10",
      diasAfastamento: 2,
      cid: "J11",
      medicoNome: "Dra. Teste",
      medicoCrm: "CRM-1",
      anexoPath: `${USER}/a.jpg`,
      observacao: null,
      status: "pendente",
      observacaoRh: null,
      validadoEm: null,
      createdAt: "2027-01-10T10:00:00Z",
    });
    expect(mapCertificate({ ...row, profiles: undefined }).userName).toBeNull();
  });
});

describe("useCertificateQueue (fila do DP)", () => {
  it("fila vazia termina sem erro", async () => {
    const { result } = renderHook(() => useCertificateQueue("pendente"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.items).toEqual([]);
  });

  it("erro na consulta vira mensagem clara", async () => {
    const originalFrom = supabaseMock.from.getMockImplementation() as ((...args: unknown[]) => unknown) | undefined;
    supabaseMock.from.mockImplementation(((table: string) => {
      if (table !== "medical_certificates") return originalFrom!(table);
      const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        limit: () => builder,
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve({ data: null, error: { message: "boom" } }).then(resolve),
      };
      return builder;
    }) as never);
    try {
      const { result } = renderHook(() => useCertificateQueue("todos"));
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.error).toBe("Não foi possível carregar a fila de atestados.");
      expect(result.current.items).toEqual([]);
    } finally {
      supabaseMock.from.mockImplementation(originalFrom as () => unknown);
    }
  });
});