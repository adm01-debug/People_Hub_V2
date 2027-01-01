import { useState, useEffect } from "react";
import { User, Loader2, Camera, Mail, Briefcase, Building2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/** Extrai o caminho no bucket `avatars` só quando o avatar está na pasta do próprio usuário. */
function previousAvatarPath(url: string | null, userId: string): string | null {
  if (!url) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const path = decodeURIComponent(url.slice(idx + marker.length).split("?")[0]);
  return path.startsWith(`${userId}/`) ? path : null;
}

export function ProfileTab() {
  const { user, profile, refreshProfile } = useAuth();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name ?? "");
      setDepartment(profile.department ?? "");
      setJobTitle(profile.job_title ?? "");
    }
  }, [profile]);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem (JPG, PNG, WEBP ou GIF).");
      announceError("Selecione um arquivo de imagem");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("A imagem deve ter no máximo 2 MB.");
      announceError("A imagem deve ter no máximo 2 MB");
      return;
    }

    setUploadingAvatar(true);
    const previousAvatarUrl = profile?.avatar_url ?? null;
    try {
      const fileExt = (file.name.split('.').pop() ?? 'jpg').toLowerCase();
      // Pasta por usuario: a policy do bucket exige (storage.foldername(name))[1] = auth.uid().
      const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { contentType: file.type, upsert: false });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      await refreshProfile();
      const previousPath = previousAvatarPath(previousAvatarUrl, user.id);
      if (previousPath) {
        // Falha ao remover a foto antiga não desfaz a troca nem mostra erro.
        await supabase.storage.from("avatars").remove([previousPath]).catch(() => undefined);
      }
      toast.success("Foto de perfil atualizada!");
      announceSuccess("Foto de perfil atualizada!");
    } catch (error) {
      toast.error("Erro ao subir imagem: " + (error instanceof Error ? error.message : "erro desconhecido"));
      announceError("Erro ao subir imagem");
    } finally {
      setUploadingAvatar(false);
      // Permite reenviar o mesmo arquivo apos um erro.
      e.target.value = "";
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: name,
          department,
          job_title: jobTitle,
        })
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      if ('vibrate' in navigator) navigator.vibrate([10, 30, 10]);
      toast.success("Perfil atualizado com sucesso!");
      announceSuccess("Perfil atualizado com sucesso!");
    } catch (error) {
      toast.error("Erro ao atualizar perfil: " + (error instanceof Error ? error.message : "erro desconhecido"));
      announceError("Erro ao atualizar perfil");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Perfil do Usuário
        </CardTitle>
        <CardDescription>Atualize suas informações pessoais</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Avatar Section */}
        <div className="flex flex-col items-center gap-4 pb-4">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-primary/20 bg-muted flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="h-12 w-12 text-muted-foreground" />
              )}
              {uploadingAvatar && (
                <div className="absolute inset-0 bg-foreground/40 flex items-center justify-center">
                  <Loader2 className="h-8 w-8 text-background animate-spin" />
                </div>
              )}
            </div>
            <label className="absolute bottom-0 right-0 p-2 bg-primary text-primary-foreground rounded-full cursor-pointer shadow-md hover:scale-110 transition-transform duration-200">
              <Camera className="h-4 w-4" />
              <input type="file" className="hidden" accept="image/*" onChange={handleUploadAvatar} disabled={uploadingAvatar} />
            </label>
          </div>
          <div className="text-center">
            <h3 className="font-bold text-lg">{profile?.full_name || "Seu Nome"}</h3>
            <p className="text-sm text-muted-foreground">{profile?.job_title || "Cargo não definido"}</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" /> Nome Completo
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              className="hover:border-primary/30"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" /> Email
            </label>
            <Input value={user?.email ?? ""} disabled className="bg-muted/50 cursor-not-allowed opacity-80" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary" /> Cargo
            </label>
            <Input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Ex: Desenvolvedor Senior"
              className="hover:border-primary/30"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" /> Departamento
            </label>
            <Input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Ex: Engenharia"
              className="hover:border-primary/30"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button
            onClick={handleSaveProfile}
            disabled={savingProfile || !name.trim()}
            className="gradient-primary min-w-[160px] shadow-glow hover:translate-y-[-2px] transition-all duration-300"
          >
            {savingProfile ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar Alterações"
            )}
          </Button>
        </div>

        <div className="pt-4 mt-4 border-t">
          <a
            href="/meu-perfil"
            className="text-sm font-medium text-primary hover:underline"
          >
            Gerenciar informações pessoais completas (dependentes, endereços, documentos, habilidades…)
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
