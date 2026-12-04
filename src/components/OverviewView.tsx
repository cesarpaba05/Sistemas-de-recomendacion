import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ActiveTab,
  AssociationRule,
  ItemStat,
  StrategicDecision,
  Transaction,
} from '../types/apriori';
import { NetworkGraph } from './NetworkGraph';

interface OverviewViewProps {
  transactions: Transaction[];
  rules: AssociationRule[];
  itemStats: ItemStat[];
  decisions: StrategicDecision[];
  onNavigateTab: (tab: ActiveTab) => void;
  onFilterByProduct: (product: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  transactions,
  rules,
  itemStats,
  decisions,
  onNavigateTab,
  onFilterByProduct,
}) => {
  const firstFive = transactions.slice(0, 5);
  const topRules = rules.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* 1. Primeras 5 Transacciones + Top Ranking Rules (2-column balanced grid) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* Primeras 5 Transacciones */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Primeras 5 Transacciones
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Muestra inicial de la base transaccional activa
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              <span>Ver todas ({transactions.length})</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-24">Ticket</th>
                  <th className="py-2.5 px-4">Productos</th>
                  <th className="py-2.5 px-4 text-right w-16">Ítems</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {firstFive.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900">
                      {tx.id}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {tx.items.join(' · ')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {tx.items.length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Top 6 Ranking Rules */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Ranking de Reglas Principales
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ordenadas por índice compuesto de Soporte, Confianza y Lift
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('rules')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              <span>Ver ranking ({rules.length})</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            {topRules.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Ajusta los acotamientos en el panel izquierdo para descubrir reglas activas.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 w-10">#</th>
                    <th className="py-2.5 px-4">Asociación</th>
                    <th className="py-2.5 px-3 text-right">Soporte</th>
                    <th className="py-2.5 px-3 text-right">Conf.</th>
                    <th className="py-2.5 px-4 text-right">Lift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {topRules.map((rule, idx) => (
                    <tr key={rule.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {rule.antecedent.join(' + ')}
                        <span className="mx-1 text-blue-700">→</span>
                        {rule.consequent.join(' + ')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {(rule.support * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {(rule.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {rule.lift.toFixed(2)}×
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* 2. Interactive Node Graph Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Grafo de Relaciones entre Productos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Red dirigida de recomendaciones: cada arista representa una regla Antecedente → Consecuente
            </p>
          </div>
        </div>
        <NetworkGraph
          rules={rules}
          itemStats={itemStats}
          compact
          onExpand={() => onNavigateTab('graph')}
          onSelectProductFilter={onFilterByProduct}
        />
      </section>

      {/* 3. Toma de Decisiones Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Toma de Decisiones Estratégicas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ofertas, ubicación en piso, innovaciones, venta conjunta y movimiento de inventario
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('decisions')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
          >
            <span>Abrir centro de decisiones y simulador</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {decisions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
            Ajusta los acotamientos para habilitar recomendaciones estratégicas basadas en reglas.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {decisions.slice(0, 6).map((d) => (
              <div
                key={d.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-blue-700">
                    {d.category === 'oferta'
                      ? 'Oferta de Productos'
                      : d.category === 'ubicacion'
                        ? 'Ubicación y Layout'
                        : d.category === 'innovacion'
                          ? 'Innovaciones y Kits'
                          : d.category === 'venta_conjunta'
                            ? 'Ventas Conjuntas'
                            : 'Movimiento de Inventario'}
                  </p>
                  <h3 className="text-xs font-semibold text-slate-900 text-balance">
                    {d.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {d.action}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 text-[11px] font-mono tabular-nums text-slate-500">
                  Conf {(d.confidence * 100).toFixed(0)}% · Lift {d.lift.toFixed(2)}×
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
