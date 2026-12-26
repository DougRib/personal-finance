# Cartão de crédito, faturas e parcelas: plano

**Especificação:** [controle financeiro](../specs/2026-12-26-controle-financeiro-design.md), entrega 1B (cartão e parcelas).
Importação, limites por categoria, metas e projeção ficam para planos próprios.

## Regras decididas

| Tema | Regra |
|---|---|
| Fatura | Identificada pelo mês do vencimento. Não é uma tabela: sai das parcelas e dos pagamentos |
| Fechamento | Compra no dia do fechamento já entra na fatura seguinte. Dia 31 em mês curto é o último dia |
| Parcelas | Faturas consecutivas; os centavos que sobram vão nas primeiras |
| Compra antiga | "Parcelas já pagas" não são criadas; as demais caem nos meses em que cairiam |
| Mover | A compra inteira anda uma fatura para trás ou para a frente |
| Pagamento | Lançamento `card_payment` no banco: debita o saldo e não é gasto. Pode ser parcial; o resto fica na mesma fatura, sem juros calculados |
| Consistência | Uma fatura nunca fica paga a mais: pagamento acima do que falta, e excluir ou mover que causaria isso, são recusados |
| Limite | Usado = todas as parcelas menos os pagamentos. A compra acima do limite é aceita e aparece em vermelho |
| Gastos | Cada parcela conta como gasto no mês da sua fatura |
| Sobra | Desconta o que falta das faturas do mês e das atrasadas |

## Review Focus

1. Compra no dia 29, 30 ou 31 com fechamento no fim do mês: nenhum mês pulado nem repetido.
2. Dois toques em "pagar fatura": um só pagamento passa do limite do que falta.
3. Excluir uma compra de fatura já paga: recusado com mensagem clara.
4. ID de cartão, compra ou banco de outro usuário: 404.
5. Parcelado maior que o número de centavos, ou "já pagas" igual ao total: recusado.

## Tarefas

Cada uma termina com seu teste passando e um commit.

- [ ] **1. Regras** (`packages/domain/src/card.ts`, teste `test/card.test.ts`): `invoiceMonthFor(date, cycle)`,
  `invoiceDates(month, cycle)`, `splitInstallments(total, count)`, `planInstallments(purchase, cycle)`,
  `invoiceStatus(totals, cycle, today)`; tipo de lançamento `card_payment`.
- [ ] **2. Formatos** (`packages/contracts`): `cardInput`, `cardPatch`, `purchaseInput`, `movePurchaseInput`;
  respostas `Card`, `Invoice`, `InvoiceDetail`; `Overview.invoices`; `Transaction.cardId`.
- [ ] **3. Banco e API** (`modules/cards/`, teste `apps/api/test/cards.test.ts`): tabelas `cards`,
  `card_purchases`, `card_installments` com RLS; rotas `/cards`, `/cards/:id/purchases`,
  `/cards/:id/invoices/:month[/pay|/unpay]`, `/purchases/:id[/move]`; painel e exportação.
- [ ] **4. Telas** (`apps/app/src/features/cards/`): aba Cartões, compra pelo mesmo formulário de lançamento,
  faturas no painel e na régua.
- [ ] **5. Fluxo completo** (`e2e/flow.spec.ts`): cadastrar cartão, comprar parcelado, pagar a fatura, conferir a sobra.
