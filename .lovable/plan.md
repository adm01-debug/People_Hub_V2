

## Teste manual do atalho Alt+Shift+H em múltiplas páginas

Validar via browser automation que o atalho global de alto contraste funciona consistentemente em Dashboard, Clima e PDI, e que é corretamente ignorado quando o foco está em campos editáveis.

### Cenários

1. **Dashboard (`/`)**
   - Pressionar `Alt+Shift+H` → confirmar que `<html>` ganha classe `hc`, toast "Alto contraste ativado" aparece, `localStorage["rh360-high-contrast"] === "true"`.
   - Pressionar novamente → classe removida, toast "Alto contraste desativado", localStorage `"false"`.

2. **Clima (`/clima`)**
   - Repetir toggle ON/OFF → confirmar mesmo comportamento (estado persiste entre rotas).

3. **PDI (`/pdi`)**
   - Repetir toggle ON/OFF → idem.

4. **Supressão em Input (na página com campo de busca/form mais acessível, ex.: Clima ou PDI)**
   - Focar um `<input>` ou `<textarea>` visível.
   - Pressionar `Alt+Shift+H` enquanto digita.
   - Confirmar: classe `hc` **não** muda, **nenhum toast** aparece, valor digitado contém os caracteres esperados (ou a tecla é simplesmente ignorada pelo browser quando não imprimível).

### Ferramentas

- `browser--navigate_to_sandbox` para cada rota.
- `browser--act` (mode `structured`, method `press`, arguments `["Alt+Shift+H"]`) no `body` para disparar o atalho global.
- `browser--act` para focar input antes do teste de supressão.
- `browser--extract` para ler `document.documentElement.classList.contains("hc")` e `localStorage.getItem("rh360-high-contrast")` após cada toggle.
- `browser--read_console_logs` para garantir ausência de erros.
- `browser--screenshot` em pelo menos um estado HC ativo para evidência visual.

### Critério de sucesso

- 6 toggles bem-sucedidos (3 páginas × ON/OFF), cada um refletido em `hc` class + localStorage + toast.
- 1 toggle suprimido com input focado: nenhuma mudança de estado, nenhum toast.
- Console sem erros novos.

### Pré-requisitos / parada

- Se cair em `/auth`, parar e pedir login ao usuário (sem preencher credenciais).
- Se browser falhar ao iniciar, reportar e parar (sem retry).

### Fora de escopo

- Sem alteração de código.
- Sem teste de outros atalhos.
- Sem validação visual detalhada do estilo `hc` (só presença da classe).

