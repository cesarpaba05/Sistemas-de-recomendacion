import React, { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { DatasetMeta, ItemStat, Transaction } from '../types/apriori';
import {
  exportTransactionsToCsv,
  exportTransactionsToExcel,
} from '../engine/fileParser';

interface TransactionsViewProps {
  transactions: Transaction[];
  itemStats: ItemStat[];
  datasetMeta: DatasetMeta;
  onFilterByProduct: (product: string) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  itemStats,
  datasetMeta,
  onFilterByProduct,
}) => {
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(50);

  const firstFive = useMemo(() => transactions.slice(0, 5), [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (tx) =>
        tx.id.toLowerCase().includes(q) ||
        tx.items.some((item) => item.toLowerCase().includes(q))
    );
  }, [transactions, search]);

  const visibleTransactions = useMemo(
    () => filteredTransactions.slice(0, pageSize),
    [filteredTransactions, pageSize]
  );

  const maxCount = itemStats[0]?.count ?? 1;

  return (
    <div className="space-y-8">
      {/* Primeras 5 Transacciones */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Primeras 5 Transacciones
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Muestra inicial de cestas normalizadas para verificación de la base transaccional
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            5 de {transactions.length} registros
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-5 w-32">Transacción</th>
                <th className="py-2.5 px-5">Productos en Cesta</th>
                <th className="py-2.5 px-5 text-right w-28">Ítems</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {firstFive.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-5 font-mono tabular-nums text-xs font-semibold text-slate-900">
                    {tx.id}
                  </td>
                  <td className="py-2.5 px-5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tx.items.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => onFilterByProduct(item)}
                          title={`Filtrar reglas de ${item}`}
                          className="px-2 py-0.5 text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-800 rounded transition-colors cursor-pointer"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono tabular-nums text-xs text-slate-600">
                    {tx.items.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-column layout: Full Base Transaccional + Item Frequency */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Base Transaccional Completa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {datasetMeta.notes || `${transactions.length} transacciones cargadas`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportTransactionsToCsv(transactions, 'base_transaccional_apriori.csv')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportTransactionsToExcel(
                    transactions,
                    'base_transaccional_apriori.xlsx'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Excel</span>
              </button>
            </div>
          </div>

          <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/40">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por ID de ticket o producto..."
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Mostrando {visibleTransactions.length} de {filteredTransactions.length}
            </span>
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                <tr className="text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-5 w-28">ID</th>
                  <th className="py-2.5 px-5">Artículos Adquiridos</th>
                  <th className="py-2.5 px-5 text-right w-24">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {visibleTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-5 font-mono tabular-nums font-semibold text-slate-900">
                      {tx.id}
                    </td>
                    <td className="py-2.5 px-5 text-slate-700 leading-relaxed">
                      {tx.items.join(' · ')}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-600">
                      {tx.items.length}
                    </td>
                  </tr>
                ))}
                {visibleTransactions.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      Ninguna transacción coincide con "{search}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredTransactions.length > visibleTransactions.length && (
            <div className="px-5 py-3 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => setPageSize((s) => s + 100)}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Cargar 100 transacciones más
              </button>
            </div>
          )}
        </section>

        {/* Product Frequency Distribution */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Soporte Individual (L₁)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Frecuencia de aparición por producto en la base
            </p>
          </div>

          <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
            {itemStats.map((stat) => (
              <button
                key={stat.name}
                type="button"
                onClick={() => onFilterByProduct(stat.name)}
                className="w-full text-left px-5 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <span className="font-medium text-slate-900 truncate">
                    {stat.name}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 shrink-0">
                    {stat.count} ({(stat.support * 100).toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full"
                    style={{ width: `${Math.max(4, (stat.count / maxCount) * 100)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
