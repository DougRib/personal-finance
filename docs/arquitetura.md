# Arquitetura

## Visão geral

```mermaid
flowchart LR
  app["apps/app<br/>Expo: Android, iPhone, web"] -->|HTTP| api["apps/api<br/>Fastify"]
  api --> db[("PostgreSQL<br/>ou PGlite embutido")]
  app --> contracts["packages/contracts<br/>formatos da API"]
  api --> contracts
  app --> domain["packages/domain<br/>regras puras"]
  api --> domain
  contracts --> domain
```

| Pasta | Responsabilidade | Não pode |
|---|---|---|
| `packages/domain` | Dinheiro, datas, vencimentos, saldo, sobra | Depender de qualquer pacote (há teste) |
| `packages/contracts` | Validação das entradas (Zod) e tipos das respostas | Acessar rede ou banco |
| `apps/api/src/modules/<nome>` | `routes.ts` (HTTP), `service.ts` (casos de uso), `repository.ts` (consultas) | Colocar regra de negócio na rota |
| `apps/app/app` | Uma linha por rota | Ter lógica |
| `apps/app/src/features/<nome>` | Telas e formulários de cada funcionalidade | Definir cores ou chamar `fetch` direto |
| `apps/app/src/ui` | Componentes e tema | Conhecer finanças |
| `apps/app/src/lib` | Cliente da API, sessão, buscas | Desenhar tela |

## Visual

Vidro translúcido sobre um fundo em gradiente, nos temas claro e escuro. As telas usam as peças de `apps/app/src/ui`:

| Peça | Para quê |
|---|---|
| `theme.tsx` | Todas as cores, raios e acentos. As cores dos gráficos foram validadas para daltonismo |
| `Aurora.tsx` | Fundo; só se move no login e nas boas-vindas, para não pesar |
| `Glass.tsx` | Superfície de vidro (desfoque na web e no iPhone) |
| `Tap.tsx` | Tudo que é clicável: efeito ao passar o cursor e ao tocar |
| `motion.tsx` | Entrada (`Appear`) e saída (`Presence`) suaves |
| `Sheet.tsx` e `FormCard.tsx` | Janela dos formulários e os cartões que agrupam campos |
| `Badge.tsx` | Selo de situação: vermelho, amarelo, verde ou neutro |
| `Toaster.tsx` | Avisos de canto; a fila fica em `lib/toast.ts` |
| `StatCard.tsx` | Cartão de um número, nos resumos das telas |

- Gravação usa `useAction(ação, 'Mensagem')`: o aviso de sucesso ou de erro sai sozinho.
  O `error` da folha é só para problema de preenchimento.
- A gravidade de um alerta é regra de domínio (`alert.ts`): atrasada é vermelho; vencer em até 3 dias
  ou usar 80% do limite é amarelo.

- Algo que abre e fecha precisa de `Presence` em volta, senão some sem a animação de saída.
- Em gráficos e listas, a chave de cada item é o identificador, nunca o nome: nomes se repetem enquanto os dados carregam.
- Ícone é enfeite e fica fora da leitura de tela; o nome do botão vem do texto.

## Regras que todo código segue

- Dinheiro é inteiro em centavos.
- Datas financeiras são `AAAA-MM-DD`, sem hora. O "hoje" vem do aparelho.
- O saldo não é gravado: é o saldo inicial mais os lançamentos.
- "Paga" e "atrasada" não são gravadas: existe o lançamento do pagamento, ou a data passou.
- A fatura do cartão não é uma tabela: é a soma das parcelas de um mês, menos os pagamentos (`card_payment`).
  Pagar a fatura não é gasto; o gasto é cada parcela. Operações que mexem em fatura travam o cartão antes.
- Toda consulta de dados roda em `database.scoped(userId, ...)`. O PostgreSQL filtra por dono (Row-Level Security),
  e chaves estrangeiras compostas impedem apontar para registro de outra pessoa.
- Mensagem de erro para o usuário é um `AppError`; o resto vira "Algo deu errado".
- Nada de valor, descrição ou busca em log.

## Adicionar uma funcionalidade

Exemplo: limite por categoria.

1. **Regra:** escreva o teste e a função em `packages/domain`.
2. **Formato:** acrescente a entrada e a resposta em `packages/contracts`.
3. **Banco:** edite `apps/api/src/db/schema.ts` e rode `pnpm --filter @mywallet/api db:generate`.
   Tabela nova com dado de usuário precisa de `user_id`, `GRANT` e política de RLS numa migração
   (`drizzle-kit generate --custom`; veja `0001_rls.sql`).
4. **API:** crie `modules/budgets/` e registre em `http/server.ts`. Teste, inclusive o acesso por outro usuário.
5. **App:** crie `src/features/budgets/`, a busca em `lib/queries.ts` e a rota em `app/(main)/`.

## Segurança

| Proteção | Onde |
|---|---|
| Senha com Argon2id | `modules/identity/service.ts` |
| Sessão revogável, só o hash no banco | `modules/identity/sessions.ts` |
| Cookie `httpOnly` e `SameSite=Strict` na web; cofre do sistema no celular | `identity/routes.ts`, `lib/storage.ts` |
| Contra CSRF, cabeçalho próprio em toda escrita | `http/server.ts` |
| Limite de tentativas de login | `identity/routes.ts` |
| 2FA com segredo cifrado (AES-256-GCM) | `identity/crypto.ts` |
| Cada código de 2FA e de recuperação vale uma única vez, mesmo em pedidos simultâneos | `identity/repository.ts` |

Pendente: passkeys, limpeza de sessões vencidas e cifragem dos arquivos do banco.
