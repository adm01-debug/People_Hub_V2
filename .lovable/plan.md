

## Padronizar OneOnOneForm com DatePicker do shadcn

Substituir o `<Input type="date">` em `src/components/oneonone/OneOnOneForm.tsx` pelo componente `DatePicker` (`@/components/ui/date-picker`) já usado em PDI, mantendo o `<Input type="time">` para a hora.

### Mudanças em `OneOnOneForm.tsx`

1. **Imports**
   - Adicionar `import { DatePicker } from "@/components/ui/date-picker";`
   - Trocar o estado `const [date, setDate] = useState("")` (string) por `const [date, setDate] = useState<Date | undefined>(undefined)`.

2. **Campo Data**
   - Substituir:
     ```tsx
     <Input id="oneonone-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
     ```
   - Por:
     ```tsx
     <DatePicker
       id="oneonone-date"
       value={date}
       onChange={setDate}
       placeholder="Selecione a data"
       aria-label="Data da 1:1"
     />
     ```

3. **Submit (`handleSubmit`)**
   - Atualizar a guarda: `if (!reportId || !date || !time) return;`
   - Construir o ISO usando componentes locais da `Date` para evitar shift de fuso (mesmo padrão recomendado nas mensagens anteriores):
     ```ts
     const [hh, mm] = time.split(":").map(Number);
     const local = new Date(date);
     local.setHours(hh, mm, 0, 0);
     const iso = local.toISOString();
     ```
   - Reset após sucesso: `setDate(undefined);`

4. **Reset no `defaultReportId`**
   - Manter reset de `time`, `notes`, `reportId` como já está; apenas trocar `setDate("")` por `setDate(undefined)`.

5. **Botão Agendar**
   - `disabled={!reportId || !date || submitting}` (continua válido — `date` agora é `Date | undefined`).

### Não muda

- Layout grid 2 colunas (Data | Hora) — `DatePicker` ocupa a coluna esquerda com `w-full`.
- Campo Hora (`<Input type="time">`) — fora do escopo desta padronização.
- Demais campos (Liderado, Duração, Pauta).
- Nenhum outro arquivo precisa ser tocado.

### Validação

- Abrir "Agendar 1:1" no preview, confirmar que o popover de calendário abre, navega meses, seleciona data e fecha.
- Salvar uma 1:1 e verificar que aparece na aba "Próximas" com a data correta (sem shift de fuso, graças ao uso de componentes locais).
- Testar também via "Minha Equipe" → botão "Agendar" no card do liderado (mesmo formulário, `defaultReportId` preenchido).

### Resultado esperado

- UX de seleção de data uniforme com PDI/Ações.
- Sem dependência de input nativo `type="date"` (evita variações entre browsers).
- Sem shift de fuso ao persistir `scheduled_at`.

