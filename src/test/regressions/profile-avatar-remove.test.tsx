import { describe, it, expect, beforeEach, vi } from "vitest";

const authState = vi.hoisted(() => ({
  profile: { avatar_url: null as string | null } as null | { avatar_url: string | null },
  refreshProfile: vi.fn(async () => undefined),
  userId: "user-1",
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { id: authState.userId },
    profile: authState.profile,
    refreshProfile: authState.refreshProfile,
  }),
}));

import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { ProfileTab } from "@/components/configuracoes/ProfileTab";
import { toast } from "sonner";

const toastError = vi.spyOn(toast, "error");

const remove = vi.fn(() => Promise.resolve({ data: [], error: null }));
const upload = vi.fn(() => Promise.resolve({ data: { path: "novo" }, error: null }));
const getPublicUrl = vi.fn(() => ({
  data: { publicUrl: "https://proj.supabase.co/storage/v1/object/public/avatars/user-1/novo.png" },
}));

const updateMock = vi.fn(() => {
  const chain = { eq: vi.fn(() => Promise.resolve({ data: null, error: null })) };
  return chain;
});

function findAvatarInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement | null;
  if (!input) throw new Error("input file do avatar não encontrado");
  return input;
}

function setup() {
  (supabaseMock.storage.from as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
    upload,
    getPublicUrl,
    remove,
  });
  (supabaseMock.from as unknown as ReturnType<typeof vi.fn>).mockImplementation((table: string) => {
    if (table === "profiles") return { update: updateMock };
    return {};
  });
}

describe("ProfileTab — remove a foto anterior ao trocar o avatar (E086)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastError.mockClear();
    authState.profile = {
      avatar_url: "https://proj.supabase.co/storage/v1/object/public/avatars/user-1/antigo.png",
    };
    setup();
  });

  it("chama remove com o caminho anterior quando ele está na pasta do usuário", async () => {
    const { container } = render(<ProfileTab />);
    const file = new File(["x"], "novo.png", { type: "image/png" });
    fireEvent.change(findAvatarInput(container), { target: { files: [file] } });

    await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
    expect(remove).toHaveBeenCalledWith(["user-1/antigo.png"]);
  });

  it("sem foto anterior não chama remove", async () => {
    authState.profile = { avatar_url: null };
    const { container } = render(<ProfileTab />);
    const file = new File(["x"], "novo.png", { type: "image/png" });
    fireEvent.change(findAvatarInput(container), { target: { files: [file] } });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(remove).not.toHaveBeenCalled();
  });

  it("não remove avatar que não está na pasta do próprio usuário", async () => {
    authState.profile = {
      avatar_url: "https://proj.supabase.co/storage/v1/object/public/avatars/user-2/de-outro.png",
    };
    const { container } = render(<ProfileTab />);
    const file = new File(["x"], "novo.png", { type: "image/png" });
    fireEvent.change(findAvatarInput(container), { target: { files: [file] } });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(remove).not.toHaveBeenCalled();
  });

  it("falha na remoção não desfaz a troca nem mostra erro", async () => {
    remove.mockRejectedValueOnce(new Error("falha ao remover"));
    const { container } = render(<ProfileTab />);
    const file = new File(["x"], "novo.png", { type: "image/png" });
    fireEvent.change(findAvatarInput(container), { target: { files: [file] } });

    await waitFor(() => expect(authState.refreshProfile).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });
});
