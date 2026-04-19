
Análise de sentimento por comentário na aba Comentários (Clima), via Lovable AI Gateway, com badge colorido. Foco: simples, barato, cacheado, sem mudar schema.

## Arquitetura

### Backend — Edge Function `analyze-sentiment`
- **Path**: `supabase/functions/analyze-sentiment/index.ts`
- **Auth**: requer JWT (admin-only no client; função valida sessão).
- **Input**: `{ comments: { id: string, text: string }[] }` (batch até 50 por chamada).
- **Modelo**: `google/gemini-3-flash-preview` (default — barato e rápido para classificação).
- **Técnica**: tool calling com schema estruturado (mais confiável que pedir JSON).
- **Schema da tool**:
  ```json
  {
    "name": "classify_sentiments",
    "parameters": {
      "type": "object",
      "properties": {
        "results": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": { "type": "string" },
              "sentiment": { "type": "string", "enum": ["positive", "neutral", "negative"] }
            },
            "required": ["id", "sentiment"]
          }
        }
      },
      "required": ["results"]
    }
  }
  ```
- **System prompt** (PT-BR): "Classifique o sentimento geral de cada comentário de pesquisa de clima como positive, neutral ou negative. Retorne um item por id."
- **Erros**: 429 → mensagem "Limite de requisições atingido"; 402 → "Créditos esgotados". Surface ambos no toast do client.
- **Output**: `{ results: { id, sentiment }[] }`.
- **Config**: adicionar bloco em `supabase/config.toml` se necessário (verify_jwt já é default true — manter).

### Frontend

#### Hook `useSentimentAnalysis` (`src/hooks/useSentimentAnalysis.ts`)
- Cache em memória por hash do texto (Map<string, sentiment>) → evita re-análise ao paginar/voltar.
- Função `analyzeBatch(comments)` faz `supabase.functions.invoke('analyze-sentiment', { body: { comments } })`.
- Estado: `sentiments: Record<commentId, sentiment | 'loading' | 'error'>`.
- Auto-trigger: useEffect ao receber lista de comentários, dispara análise dos que ainda não estão no cache.
- Toast em erro (429/402 mensagens específicas).

#### Componente `SentimentBadge` (`src/components/clima/SentimentBadge.tsx`)
- Props: `sentiment: 'positive' | 'neutral' | 'negative' | 'loading'`.
- Visual: badge pequeno com ícone + label.
- **Cores via tokens semânticos** (NÃO hex direto):
  - positive: `bg-success/10 text-success border-success/20` (verificar token success em `index.css`/`tailwind.config.ts`; se ausente, adicionar `--success: 142 71% 45%` HSL).
  - neutral: `bg-muted text-muted-foreground border-border`.
  - negative: `bg-destructive/10 text-destructive border-destructive/20`.
  - loading: skeleton pulse com `bg-muted`.
- Ícones lucide: `Smile`, `Meh`, `Frown`.

#### Integração em `CommentsTab.tsx`
- Adicionar `useSentimentAnalysis` no topo, passando lista atual de comentários.
- Renderizar `<SentimentBadge sentiment={sentiments[c.id]} />` ao lado de cada comentário (provavelmente no header do card de comentário, junto da data).
- Não bloquear render — comentários aparecem imediatamente, badge aparece quando análise chega.

### Design tokens
Verificar `src/index.css` e `tailwind.config.ts`:
- Se `--success` não existir → adicionar (HSL) em `:root` e `.dark`, mais entrada `success` em `tailwind.config.ts theme.extend.colors`.
- `destructive` já existe (shadcn default).

## Fluxo
1. Admin abre aba Comentários → CommentsTab pede página 1 ao backend (RPC já existente).
2. RPC retorna comentários sem user_id (já validado).
3. useSentimentAnalysis filtra IDs novos → chama edge function em batch.
4. Edge function chama Lovable AI Gateway com tool calling → retorna `[{id, sentiment}]`.
5. Hook atualiza state → badges aparecem progressivamente.
6. Trocar pesquisa/página → cache evita re-chamar comentários já vistos.

## Custos & limites
- 1 chamada por página (até 20 comentários cada). Modelo flash → muito barato.
- Cache em memória zera ao recarregar página (aceitável; persistir exigiria nova tabela — fora do escopo).

## Critérios de validação
- TS build limpo.
- Smoke /clima → Comentários: badges aparecem (loading → colorido) em até ~3s para batch.
- Network: chamada para `/functions/v1/analyze-sentiment` com payload `{comments:[{id,text}]}`. Sem `user_id` no payload (somente texto + id da resposta).
- Trocar pesquisa: nova batch chamada; voltar à pesquisa anterior: badges instantâneos (cache hit).
- Forçar erro (desligar internet) → toast amigável.

## Modo
Default mode (1 edge function nova + 1 hook + 1 componente + edição CommentsTab + possível ajuste de tokens).

Quer aprovar?
