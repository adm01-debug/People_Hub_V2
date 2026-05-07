# Configuração de Proteção de Branch - Regressões de Fuso Horário

Para garantir que nenhuma regressão de fuso horário entre no `main`, siga estas etapas no GitHub:

1. Vá para **Settings** -> **Branches**.
2. Clique em **Add branch protection rule** (ou Edit na regra da `main`).
3. Marque **Require status checks to pass before merging**.
4. Pesquise e adicione os seguintes checks:
   - `Tests in UTC`
   - `Tests in America/Sao_Paulo`
   - `Tests in Asia/Tokyo`
   - `Tests in Pacific/Kiritimati`
5. Clique em **Save changes**.

Isso bloqueará o merge se os testes falharem em qualquer um desses fusos horários críticos.
