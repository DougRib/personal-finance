# My Wallet (nome provisório): controle financeiro pessoal

**Status:** entrega 1A construída; da 1B, cartão e parcelas construídos (faltam importação, limites, metas e projeção) (protótipo em [prototipo.html](../../design/prototipo.html))
**Data:** 26/12/2026

## 0. Decisões

| # | Decisão | Situação |
|---|---|---|
| 1 | Projeto novo, sem reaproveitar a base de um app anterior | Aprovada |
| 2 | Uso pessoal por enquanto | Aprovada |
| 3 | Código no GitHub, em repositório público, aberto a parcerias | Aprovada |
| 4 | Nome | Provisório (**My Wallet**); decidir no final |
| 5 | Visual (protótipo com tema Jabuticaba, Maré e Grafite) | Bem recebido; ajuste final no fim |
| 6 | TypeScript de ponta a ponta, app em Expo | Aprovada |
| 7 | Rodar no computador do usuário com banco embutido; publicar depois para usar fora de casa | Proposta |

### Abordagens para o ponto de partida

| Abordagem | A favor | Contra |
|---|---|---|
| **A. Evoluir um app anterior** | Login, 2FA e telas já existiam | O núcleo (dinheiro, saldo, fatura) precisaria ser refeito por baixo de telas em uso |
| **B. Novo, portando peças (recomendada)** | Modelo correto desde o primeiro dia; DDD sem remendo; design novo | Telas são refeitas; leva um tempo até igualar o que já existe |
| **C. Fork de um open source** | Muitas funções prontas | Actual é local-first e sem ciclo de fatura brasileiro; Sure é Ruby e AGPL |

## 1. Benchmark de mercado

Preços e notas vêm sobretudo de blogs comparativos, que divergem entre si e têm interesse comercial. Confirme nos sites oficiais.

| App | Faz bem | Reclamações encontradas | Preço citado |
|---|---|---|---|
| Organizze | Simplicidade, cartões | Cancelamento e reembolso; relatos isolados de fatura com valor errado. Reclame Aqui: 8,6/10 | Sem plano grátis permanente; anual entre R$ 199,90 e R$ 599,90 conforme a fonte |
| Mobills | Cartões, gráficos, conexão bancária | Não achei dados confiáveis | Premium anual R$ 99,90 |
| Minhas Economias | Grátis no manual | Perda de histórico após atualização; interface reformulada mal avaliada | R$ 199,90/ano (plano com Open Finance) |
| Kinvo (BTG) | Consolidação de investimentos | Não é controle de gastos | R$ 179,90/ano |
| Wallet (BudgetBakers) | Manual gratuito, multiplataforma | Suporte a bancos brasileiros incerto | Freemium |
| YNAB | Método de orçamento por envelope | Preço e aumentos, conexão que quebra, redesign de 2026; sem foco no Brasil | US$ 109/ano |

**Must-have:** contas e cartões, lançamento rápido, parcelas, recorrências, categorias, orçamento, metas, importação OFX/CSV, painel do mês, exportação.

**Dores recorrentes:** assinatura, sincronização que trava ou duplica, fatura errada, mudança de interface que quebra hábitos.

**Pouco explorado (avaliação minha, não medida):**
- Projeção de caixa que soma parcelas e contas futuras.
- PF e PJ/MEI no mesmo lugar, sem misturar.
- Regras de categorização que o usuário entende e corrige.
- Meta de longo prazo com rendimento de CDI.

## 2. Repositórios open-source

Metadados consultados no GitHub em 26/12/2026; código lido em clone raso.

| Repositório | Estrelas | Licença | Stack | O que aproveitar | Complexo demais para o MVP |
|---|---|---|---|---|---|
| [Actual Budget](https://github.com/actualbudget/actual) | 31 mil | **MIT** | TypeScript, React, SQLite local com sincronização CRDT, servidor Node | Leitor de OFX/QIF/CSV, conciliação para evitar duplicados, correção de data de parcela na integração Pluggy, envelope | CRDT e modo offline |
| [Firefly III](https://github.com/firefly-iii/firefly-iii) | 26 mil | AGPL-3.0 | PHP 8.5, Laravel 13, banco SQL | Regras (gatilho + ação), cofrinhos, recorrências | Partidas dobradas completas; não achei conceito de parcelamento |
| [Sure](https://github.com/we-promise/sure) (continuação do [Maybe](https://github.com/maybe-finance/maybe), arquivado) | 20 mil | AGPL-3.0 | Ruby, Rails 8.1, PostgreSQL | Modelo de cartão com vencimento e resumo de fatura, metas, detecção de transferências | Dezenas de integrações bancárias |
| [Ghostfolio](https://github.com/ghostfolio/ghostfolio) | 10 mil | AGPL-3.0 | TypeScript, NestJS, Angular, Prisma, PostgreSQL, Redis | Gráficos de patrimônio (fase 3) | Dados de mercado |

### Regra de licença

- **MIT (Actual):** podemos copiar e adaptar código, mantendo o aviso de copyright.
- **AGPL (os demais):** usamos só as ideias. Copiar código obrigaria a abrir o fonte do nosso sistema para quem o usar pela rede.

**Proposta:** não fazer fork. Construir o nosso núcleo e trazer do Actual o leitor de arquivos (`packages/loot-core/src/server/transactions/import/`) e a lógica de conciliação (`accounts/sync.ts`).

## 3. O produto

### Diferencial

> "Quanto do meu dinheiro está livre de verdade, este mês e nos próximos doze?"

Uma planilha exige montar isso à mão. O sistema calcula a partir das faturas futuras, parcelas e contas recorrentes, com o ciclo de cartão brasileiro, e os dados continuam seus (exportação completa).

### Funcionalidades da Fase 1

Sai em duas entregas, para você usar logo.

**Entrega 1A: o dia a dia**

| Funcionalidade | O que faz |
|---|---|
| Bancos e carteiras | Saldo de cada um, ajuste de saldo, reserva fora da sobra |
| Transferências | Entre seus bancos, sem contar como gasto nem ganho |
| Entradas | Salário e outras rendas, avulsas ou mensais; marcar como recebida |
| Contas a pagar | Avulsas ou mensais, valor variável, paga, a pagar, atrasada |
| Gastos do dia a dia | Lançamento rápido (Pix, débito, dinheiro) com categoria |
| Próximos vencimentos | Aviso dentro do app do que vence nos próximos dias |
| Painel e gráficos | Sobra do mês, régua, entradas e saídas, gastos por categoria |
| Histórico | Navegar por mês, buscar e filtrar |
| Segurança e dados | Login, 2FA, exportar e excluir |

**Entrega 1B: cartão e planejamento**

| Funcionalidade | O que faz |
|---|---|
| Cartão de crédito | Faturas, limite, fechamento e vencimento |
| Compras parceladas | Parcelas nas faturas certas, com opção de mover |
| Importar extrato | OFX/CSV, com prévia e sem duplicar |
| Limite por categoria | Aviso quando estiver perto de estourar |
| Metas | Quanto guardar e quanto falta |
| Projeção | Como ficam os próximos 12 meses |

Ao marcar como paga, você escolhe o banco (o último usado já vem marcado) e pode corrigir o valor, para contas que variam, como energia e água. (Decisão minha; no protótipo o débito vai sempre no Nubank.)

**Critérios de aceite:**
- O que for salvo continua lá depois de fechar e reabrir.
- Marcar como paga debita o banco escolhido; desfazer devolve o valor.
- Uma conta mensal aparece uma vez por mês, sem duplicar.
- Importar o mesmo arquivo duas vezes não cria nada novo.
- Parcelas caem em meses consecutivos, em qualquer data de compra.
- A soma das parcelas é igual ao total, ao centavo.
- Pagar a fatura não conta como despesa de novo.
- Um usuário nunca acessa dado de outro.

### Fase 2
- Open Finance via Pluggy. O [Pluggy Passport](https://www.pluggy.ai/meu-pluggy) (antigo Meu Pluggy) é grátis para uso pessoal e só leitura; uso com dados de terceiros exige plano pago.
- Rendimento de CDI nas caixinhas, com a [série 12 do Banco Central](https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados/ultimos/1?formato=json) (CDI diário).
- Orçamento por envelope (opcional) e detecção de recorrências.
- Separação PF e PJ/MEI na interface.

### Fase 3
- Categorização por IA (só com consentimento, enviando o mínimo de dados).
- Assistente no Telegram ou WhatsApp.
- OCR de notas fiscais.
- Investimentos e patrimônio.
- App instalável (PWA) ou nativo.

### Design (referência Apple)

A referência é o comportamento, sem copiar marca ou ícones da Apple.

- **Elemento próprio:** a régua do mês, com cada conta no dia do vencimento, altura pelo valor, cheia quando paga, vazada quando falta, vermelha quando atrasou.
- **Cores:** neutros de cinza-névoa, sem branco puro no fundo, e um único acento.

| Token | Claro | Escuro |
|---|---|---|
| fundo | `#ECEDEA` | `#17161A` |
| superfície | `#F8F8F5` | `#201F24` |
| texto | `#222228` | `#E6E4E9` |
| acento (Jabuticaba) | `#6B3463` | `#C48EBB` |
| paga | `#2E6F52` | `#7FC4A0` |
| atrasada | `#A63A2A` | `#EC9783` |

Os pares de cor dos gráficos passaram no validador de paletas nos três temas, claro e escuro.

- Barra lateral no desktop, barra de abas no celular, lançamento em folha.
- Fonte do sistema, algarismos tabulares. No app, a Inter será servida junto para ficar igual no Windows.
- Estado sempre com texto ou forma, além da cor. Alvos de toque de 44 px, foco visível, "reduzir movimento" respeitado.

## 4. Arquitetura

### Linguagem: desempenho e segurança

Um controle financeiro pessoal lida com poucos milhares de lançamentos por usuário ao ano. O desempenho depende de consultas e índices, não da linguagem. Vazamento de dados costuma vir de falha de autorização, segredo exposto, log ou dependência, e isso vale para todas.

| Opção | A favor | Contra |
|---|---|---|
| **TypeScript (recomendada)** | Uma linguagem só; código do Actual é reaproveitável | Tipos somem em execução (validar entradas); cadeia de dependências npm exige cuidado |
| C# / .NET 10 | Muito rápido, tipo `decimal`, cultura forte de DDD | Duas linguagens |
| Go / Rust | Os mais rápidos; Rust é o mais rigoroso | Mais trabalho sem ganho perceptível aqui |
| Python / FastAPI | Tem `Decimal` | Duas linguagens; não reaproveita o código acima |

### Stack (como construído)

A necessidade de rodar em Android e iPhone mudou o que era só web.

- **App:** Expo (React Native) + TypeScript, um código para Android, iPhone e web; expo-router e TanStack Query.
- **API:** Fastify, por módulos, que também serve a versão web.
- **Banco:** PostgreSQL com Drizzle. Sem `DATABASE_URL`, usa o PGlite (PostgreSQL embutido), sem Docker.
- **Testes:** Vitest (domínio e API com banco real em memória) e Playwright (fluxo no navegador).
- **iPhone:** publicar app nativo exige conta Apple Developer (US$ 99/ano). Sem ela, usar pelo Expo Go ou pela web.

A estrutura de pastas, as regras e o roteiro para funcionalidades novas estão em [arquitetura.md](../../arquitetura.md).

### Modelo de dados da entrega 1A

`users`, `sessions`, `accounts`, `categories`, `bills` (a pagar e a receber), `bill_occurrences` e `transactions`.

Do cartão: `cards`, `card_purchases` e `card_installments`; a fatura não é tabela, sai das parcelas e dos pagamentos
([regras](../plans/2026-12-26-cartao-de-credito.md)). Falta `import_batches`, para a importação.
A separação PF/PJ e o `audit_log` ainda não foram modelados.

### Segurança

Toda consulta filtrada pelo dono, com Row-Level Security como segunda barreira; Argon2id; 2FA; limite de tentativas;
sessão revogável; nenhum valor ou descrição em log; exportação e exclusão (LGPD). Pendências em [arquitetura.md](../../arquitetura.md).

## Fontes

- [Organizze no Reclame Aqui](https://www.reclameaqui.com.br/empresa/organizze/)
- [Minhas Economias no Reclame Aqui](https://www.reclameaqui.com.br/empresa/minhas-economias/)
- [Comparativo de apps (preços e conexão bancária)](https://ganherecompensa.com.br/blog/apps-para-controlar-gastos-top-8-2026-gratuitos-pagos)
- [Preços do YNAB](https://costbench.com/software/personal-finance/ynab/)
- [Pluggy Passport](https://www.pluggy.ai/meu-pluggy)
- [Extrato Nubank em OFX e CSV](https://tecnoblog.net/responde/como-tirar-o-extrato-da-conta-nubank-no-aplicativo/) (conta; para a fatura do cartão não confirmei o formato, é preciso um arquivo de exemplo)
