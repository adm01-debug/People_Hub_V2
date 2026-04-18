
User wants Google login. Lovable Cloud supports Google natively via the managed OAuth solution. I need to use the Configure Social Login tool (which will be available in default mode) to scaffold `src/integrations/lovable/`. Then add a Google button to Auth.tsx.

# Plano — Adicionar login com Google

## 1. Configurar Google OAuth gerenciado
Uso a ferramenta de configuração social do Lovable Cloud que:
- Instala o pacote `@lovable.dev/cloud-auth-js`
- Gera o módulo `src/integrations/lovable/` (não devo editar manualmente)
- Habilita o provedor Google com credenciais gerenciadas pelo Lovable Cloud (sem necessidade de criar projeto no Google Cloud Console)

## 2. Atualizar `src/pages/Auth.tsx`
- Importar `lovable` de `@/integrations/lovable`
- Adicionar botão **"Continuar com Google"** com ícone, acima das tabs Entrar/Cadastrar
- Separador visual ("ou" entre o botão e o formulário de e-mail)
- Handler `handleGoogleSignIn`:
  ```ts
  const result = await lovable.auth.signInWithOAuth("google", {
    redirect_uri: window.location.origin,
  });
  if (result.error) toast(...);
  if (result.redirected) return; // browser redireciona
  ```
- Estado de loading próprio para o botão Google
- Toast de erro se falhar

## 3. Garantir redirecionamento
- Após o OAuth, o usuário cai em `/` (já protegido por `ProtectedRoute`)
- O `AuthProvider` existente já escuta `onAuthStateChange` e carrega profile + roles automaticamente
- O trigger `handle_new_user` já cria profile e role `colaborador` para novos usuários Google

## 4. Após esta tarefa
Retomo a execução da Etapa 6 (PDI) do plano "10/10" sem pausas, conforme combinado.
