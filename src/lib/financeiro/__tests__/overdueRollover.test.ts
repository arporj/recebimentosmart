// Regressão: essa exata feature (empurrar lançamento atrasado de mês fechado pra hoje, com
// bolinha vermelha + badge de dias) já foi ativada/desativada 3x no histórico do projeto —
// a última remoção (de5033f) foi porque a versão antiga corrompia o Resumo Mensal/saldo
// previsto ao mudar instanceDate sem excluir a linha dos totais. Ver overdueRolloverInstances
// em FinancialTransactionsV2.tsx: reusa o rollover já testado de instanceExpansion.ts, mas
// filtrado só para itens de meses JÁ FECHADOS e nunca incluído em monthInstances/totals.
//
// Itens em atraso do MESMO mês visualizado usam um mecanismo IRMÃO, não este: eles migram de
// verdade (sem duplicar linha) pra hoje via computeRunningBalanceWithTodayRollover, em
// balanceCalculator.ts — o saldo é fixado ANTES de mover a linha, então mover onde ela aparece
// nunca desloca quando o valor é descontado/somado. Ver balanceCalculator.test.ts.
import { describe, it, expect } from 'vitest';
import { buildOverdueRolloverInstances } from '../instanceExpansion';

describe('overdueRolloverInstances (lógica de FinancialTransactionsV2)', () => {
  const today = new Date(2026, 6, 7, 12, 0, 0); // 07/07/2026 local
  const currentMonth = new Date(2026, 6, 1); // mês visualizado = mês real atual (julho)

  function computeOverdueRollover(transactions: any[]) {
    return buildOverdueRolloverInstances(transactions, currentMonth, today);
  }

  it('empurra pra hoje um lançamento pendente de um mês já fechado (junho)', () => {
    const txs = [
      { id: 'a', type: 'expense', amount: 250, date: '2026-06-07', status: 'pending' },
    ];
    const result = computeOverdueRollover(txs as any);
    expect(result).toHaveLength(1);
    expect(result[0].instanceDate).toBe('2026-07-07');
    expect(result[0].originalInstanceDate).toBe('2026-06-07');
  });

  it('não empurra um lançamento já pago', () => {
    const txs = [
      { id: 'b', type: 'expense', amount: 250, date: '2026-06-07', status: 'paid' },
    ];
    expect(computeOverdueRollover(txs as any)).toHaveLength(0);
  });

  it('não empurra um lançamento pendente do MESMO mês visualizado (julho)', () => {
    const txs = [
      { id: 'c', type: 'expense', amount: 100, date: '2026-07-03', status: 'pending' },
    ];
    expect(computeOverdueRollover(txs as any)).toHaveLength(0);
  });

  it('não empurra uma despesa de cartão de crédito (tratada pela linha-resumo de Fatura)', () => {
    const txs = [
      { id: 'd', type: 'expense', amount: 100, date: '2026-06-10', status: 'pending', account_type: 'credit_card' },
    ];
    expect(computeOverdueRollover(txs as any)).toHaveLength(0);
  });

  it('não empurra um lançamento pendente futuro', () => {
    const txs = [
      { id: 'e', type: 'expense', amount: 100, date: '2026-08-15', status: 'pending' },
    ];
    expect(computeOverdueRollover(txs as any)).toHaveLength(0);
  });

  it('não empurra nada quando o mês visualizado não é o mês atual', () => {
    const txs = [
      { id: 'f', type: 'expense', amount: 250, date: '2026-06-07', status: 'pending' },
    ];
    expect(buildOverdueRolloverInstances(txs as any, new Date(2026, 7, 1), today)).toHaveLength(0);
  });

  // Regressão: a linha empurrada era marcada isVirtual: true. A modal de edição e as ações
  // "Confirmar hoje" / confirmar em lote tratam isVirtual como "ocorrência ainda não gravada"
  // e INSEREM um filho novo (parent_id = id do original) em vez de atualizar o registro. Editar
  // a data de um lançamento atrasado deixava o original pendente no mês passado e criava uma
  // cópia na data nova; confirmar criava uma cópia paga e o original seguia atrasado.
  it('a linha empurrada é o próprio registro físico (isVirtual false), para editar/confirmar sem duplicar', () => {
    const txs = [
      { id: 'orig', type: 'income', amount: 100, date: '2026-06-30', status: 'pending', modalidade: 'unica' },
      { id: 'filha', parent_id: 'tpl', installment_current: 4, type: 'expense', amount: 50, date: '2026-05-10', status: 'pending' },
    ];
    const result = computeOverdueRollover(txs as any);
    expect(result).toHaveLength(2);
    for (const t of result) {
      expect(t.isVirtual).toBe(false);
      expect(t.isOverdueRollover).toBe(true);
    }
    // id preservado: é por ele que a edição/confirmação atualiza o registro original
    expect(result.map(t => t.id).sort()).toEqual(['filha', 'orig']);
  });
});
