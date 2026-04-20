

## Não há campos de data pendentes em OneOnOneForm/TrainingForm

Verificação dos arquivos:

- **`OneOnOneForm.tsx`** — já usa `DatePicker` do shadcn no campo Data (padronizado em iteração anterior). Hora segue como `<Input type="time">` (fora do escopo de date picker).
- **`TrainingForm.tsx`** — **não possui campos de data**. Os campos são: Título, Descrição, Tipo, Duração (horas, numérico) e Capa (emoji/URL). Nada para padronizar.

### Onde ainda existe `<Input type="date">` em 1:1

Encontrei um único campo de data nativo restante no módulo de 1:1, **fora do escopo literal do pedido**, mas que faz parte da mesma família de UX:

- `src/components/oneonone/ActionsList.tsx` (linha 59) — campo "Prazo" ao adicionar uma ação dentro da reunião 1:1.

### Proposta

Padronizar **`ActionsList.tsx`** com o `DatePicker` do shadcn para fechar a padronização do módulo 1:1 inteiro. Sem outras mudanças.

#### Mudanças em `ActionsList.tsx`

1. **Imports**: adicionar `import { DatePicker } from "@/components/ui/date-picker";`.
2. **Estado**: trocar `const [due, setDue] = useState("")` por `const [due, setDue] = useState<Date | undefined>(undefined)`.
3. **Render**: substituir o `<Input type="date" ... className="h-9 w-40" />` por:
   ```tsx
   <DatePicker
     value={due}
     onChange={setDue}
     placeholder="Prazo"
     aria-label="Prazo da ação"
     className="h-9 w-40"
   />
   ```
4. **Submit (`submit`)**: ao chamar a mutação, converter para `YYYY-MM-DD` usando componentes locais (evita shift de fuso):
   ```ts
   const dueStr = due
     ? `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`
     : null;
   ```
   Passar `dueStr` no payload em vez da string crua. Resetar `setDue(undefined)` após sucesso.

#### Não muda

- Layout em linha (input título + date + botão) — `DatePicker` mantém `w-40`.
- Demais campos e mutações.
- `OneOnOneForm.tsx` e `TrainingForm.tsx` ficam como estão.

### Validação

- Abrir uma 1:1, ir em "Ações", adicionar nova ação com prazo via popover do calendário.
- Confirmar que o prazo persiste sem shift de fuso (dia exibido = dia escolhido).

### Resultado esperado

- Módulo 1:1 100% no `DatePicker` do shadcn.
- Confirmação de que `TrainingForm` não tem datas a padronizar.

