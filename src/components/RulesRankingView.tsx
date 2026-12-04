import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Download, Info } from 'lucide-react';
import {
  AssociationRule,
  FrequentItemset,
  RuleSortField,
  Transaction,
} from '../types/apriori';

interface RulesRankingViewProps {
  rules: AssociationRule[];
  frequentItemsets: FrequentItemset[];
  transactions: Transaction[];
  levelCounts: Record<number, number>;
  executionMs: number;
}

function getLiftInterpretation(lift: number): { label: string; className: string } {
  if (lift >= 1.5) {
    return { label: 'Sinergia Fuerte', className: 'text-emerald-700 font-semibold' };
  }
  if (lift >= 1.1) {
    return { label: 'Asociación Positiva', className: 'text-blue-700 font-medium' };
  }
  if (lift >= 0.95) {
    return { label: 'Independiente', className: 'text-slate-600' };
  }
  return { label: 'Sustitución', className: 'text-amber-700 font-medium' };
}

export const RulesRankingView: React.FC<RulesRankingViewProps> = ({
  rules,
  frequentItemsets,
  transactions,
  levelCounts,
  executionMs,
}) => {
  const [subView, setSubView] = useState<'ranking' | 'itemsets'>('ranking');
  const [sortBy, setSortBy] = useState<RuleSortField>('score');
  const [sortDesc, setSortDesc] = useState<boolean>(true);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [selectedK, setSelectedK] = useState<number | 'all'>('all');

  const sortedRules = useMemo(() => {
    const copy = [...rules];
    copy.sort((a, b) => {
      const diff = a[sortBy] - b[sortBy];
      return sortDesc ? -diff : diff;
    });
    return copy;
  }, [rules, sortBy, sortDesc]);

  const selectedRule = useMemo(
    () =>
      sortedRules.find((r) => r.id === selectedRuleId) ?? sortedRules[0] ?? null,
    [sortedRules, selectedRuleId]
  );

  const supportingTxIds = useMemo(() => {
    if (!selectedRule) return [];
    const needed = [...selectedRule.antecedent, ...selectedRule.consequent];
    return transactions
      .filter((tx) => needed.every((item) => tx.items.includes(item)))
      .slice(0, 12)
      .map((tx) => tx.id);
  }, [selectedRule, transactions]);

  const filteredItemsets = useMemo(() => {
    const list =
      selectedK === 'all'
        ? frequentItemsets
        : frequentItemsets.filter((f) => f.k === selectedK);
    return [...list].sort((a, b) => b.support - a.support || b.k - a.k);
  }, [frequentItemsets, selectedK]);

  const handleSort = (field: RuleSortField) => {
    if (sortBy === field) {
      setSortDesc((d) => !d);
    } else {
      setSortBy(field);
      setSortDesc(true);
    }
  };

  const handleExportRulesCsv = () => {
    const header =
      'Ranking,Antecedente,Consecuente,Soporte,Confianza,Lift,Apalancamiento,Conviccion,Puntuacion';
    const lines = sortedRules.map((r, idx) =>
      [
        idx + 1,
        `"${r.antecedent.join(' + ')}"`,
        `"${r.consequent.join(' + ')}"`,
        r.support.toFixed(4),
        r.confidence.toFixed(4),
        r.lift.toFixed(4),
        r.leverage.toFixed(4),
        r.conviction.toFixed(2),
        r.score.toFixed(4),
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ranking_reglas_apriori.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-view switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView('ranking')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              subView === 'ranking'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ranking de Reglas ({sortedRules.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('itemsets')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              subView === 'itemsets'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Conjuntos Frecuentes ({frequentItemsets.length})
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            Niveles Lₖ:{' '}
            {Object.entries(levelCounts)
              .map(([k, count]) => `L${k}=${count}`)
              .join(' · ')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{executionMs} ms</span>
          <button
            type="button"
            onClick={handleExportRulesCsv}
            disabled={sortedRules.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar Reglas CSV</span>
          </button>
        </div>
      </div>

      {subView === 'ranking' ? (
        sortedRules.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Ninguna regla supera los acotamientos actuales
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Disminuye el Soporte mínimo, Confianza mínima o Lift mínimo en el panel izquierdo para descubrir asociaciones válidas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
            {/* Main Ranking Table */}
            <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Ranking de Combinaciones y Reglas de Asociación
                </h2>
                <span className="text-xs text-slate-500">
                  Haz clic en una fila para ver la demostración matemática
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4 w-12">#</th>
                      <th className="py-2.5 px-4">Regla (Antecedente → Consecuente)</th>
                      <th className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('support')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Soporte</span>
                          <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('confidence')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Confianza</span>
                          <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('lift')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Lift</span>
                          <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('score')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Índice</span>
                          <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {sortedRules.map((rule, idx) => {
                      const isSelected = selectedRule?.id === rule.id;
                      const liftInfo = getLiftInterpretation(rule.lift);
                      return (
                        <tr
                          key={rule.id}
                          onClick={() => setSelectedRuleId(rule.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 font-medium">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-slate-900">
                              <span>{rule.antecedent.join(' + ')}</span>
                              <span className="mx-1.5 text-blue-700 font-semibold">
                                →
                              </span>
                              <span>{rule.consequent.join(' + ')}</span>
                            </div>
                            <div className={`text-[11px] mt-0.5 ${liftInfo.className}`}>
                              {liftInfo.label} · {rule.pairCount} cestas conjuntas
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                            {(rule.support * 100).toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {(rule.confidence * 100).toFixed(1)}%
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono tabular-nums ${liftInfo.className}`}
                          >
                            {rule.lift.toFixed(2)}×
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {(rule.score * 100).toFixed(1)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mathematical Formula & Evidence Panel */}
            {selectedRule && (
              <aside className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Desglose Matemático de Regla
                    </h3>
                    <p className="text-xs text-slate-700 mt-1 font-medium">
                      {selectedRule.antecedent.join(' + ')} →{' '}
                      {selectedRule.consequent.join(' + ')}
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Soporte S(X ∪ Y)</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {selectedRule.pairCount} / {transactions.length} ={' '}
                      {(selectedRule.support * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Soporte Antecedente S(X)</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {selectedRule.antecedentCount} / {transactions.length} ={' '}
                      {(selectedRule.supportAntecedent * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Soporte Consecuente S(Y)</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {selectedRule.consequentCount} / {transactions.length} ={' '}
                      {(selectedRule.supportConsequent * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-slate-600">Confianza S(X∪Y) / S(X)</span>
                    <span className="font-mono tabular-nums font-semibold text-blue-700">
                      {(selectedRule.confidence * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Lift Confianza / S(Y)</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {selectedRule.lift.toFixed(3)}×
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Apalancamiento (Leverage)</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {selectedRule.leverage >= 0 ? '+' : ''}
                      {(selectedRule.leverage * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Convicción</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {selectedRule.conviction >= 99
                        ? '∞ (Implicación exacta)'
                        : selectedRule.conviction.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-medium text-slate-700 mb-1.5">
                    Interpretación directa
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Cuando un cliente adquiere{' '}
                    <strong className="text-slate-900">
                      {selectedRule.antecedent.join(' + ')}
                    </strong>
                    , existe una probabilidad del{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {(selectedRule.confidence * 100).toFixed(1)}%
                    </strong>{' '}
                    de que también lleve{' '}
                    <strong className="text-slate-900">
                      {selectedRule.consequent.join(' + ')}
                    </strong>
                    , lo cual ocurre{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {selectedRule.lift.toFixed(2)} veces
                    </strong>{' '}
                    lo esperado por azar independiente.
                  </p>
                </div>

                {supportingTxIds.length > 0 && (
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-medium text-slate-700 mb-1">
                      Transacciones que respaldan la regla
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      {supportingTxIds.join(', ')}
                      {selectedRule.pairCount > supportingTxIds.length
                        ? ` (+${selectedRule.pairCount - supportingTxIds.length} más)`
                        : ''}
                    </p>
                  </div>
                )}
              </aside>
            )}
          </div>
        )
      ) : (
        /* Frequent Itemsets L_k View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Conjuntos Frecuentes Generados por Apriori (Lₖ)
            </h2>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setSelectedK('all')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  selectedK === 'all'
                    ? 'bg-white font-semibold text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Todos
              </button>
              {Object.keys(levelCounts)
                .map(Number)
                .filter((k) => levelCounts[k] > 0)
                .map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedK(k)}
                    className={`px-2.5 py-1 font-mono rounded-md cursor-pointer ${
                      selectedK === k
                        ? 'bg-white font-semibold text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    L{k} ({levelCounts[k]})
                  </button>
                ))}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-5 w-20">Nivel</th>
                  <th className="py-2.5 px-5">Combinación de Productos</th>
                  <th className="py-2.5 px-5 text-right w-28">Frecuencia</th>
                  <th className="py-2.5 px-5 text-right w-28">Soporte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredItemsets.map((itemset) => (
                  <tr key={itemset.key} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-5 font-mono tabular-nums font-semibold text-blue-700">
                      L{itemset.k}
                    </td>
                    <td className="py-2.5 px-5 font-medium text-slate-900">
                      {itemset.items.join(' + ')}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-700">
                      {itemset.count}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {(itemset.support * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
