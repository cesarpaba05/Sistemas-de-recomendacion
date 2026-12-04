import React, { useMemo, useState } from 'react';
import {
  Boxes,
  Lightbulb,
  MapPin,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  AssociationRule,
  DecisionCategory,
  ItemStat,
  StrategicDecision,
} from '../types/apriori';
import { getCartRecommendations } from '../engine/apriori';

interface DecisionsViewProps {
  decisions: StrategicDecision[];
  rules: AssociationRule[];
  itemStats: ItemStat[];
}

const CATEGORY_META: Record<
  DecisionCategory,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  oferta: { label: 'Oferta de Productos', icon: Tag },
  ubicacion: { label: 'Ubicación y Layout', icon: MapPin },
  innovacion: { label: 'Innovaciones y Kits', icon: Lightbulb },
  venta_conjunta: { label: 'Ventas Conjuntas', icon: ShoppingBag },
  inventario: { label: 'Movimiento de Inventario', icon: Boxes },
};

export const DecisionsView: React.FC<DecisionsViewProps> = ({
  decisions,
  rules,
  itemStats,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<
    DecisionCategory | 'all'
  >('all');
  const [cartItems, setCartItems] = useState<string[]>(() =>
    itemStats.length > 0 ? [itemStats[0].name] : []
  );
  const [pickerItem, setPickerItem] = useState<string>(
    itemStats[1]?.name ?? itemStats[0]?.name ?? ''
  );

  React.useEffect(() => {
    const validNames = new Set(itemStats.map((s) => s.name));
    setCartItems((prev) => {
      const kept = prev.filter((item) => validNames.has(item));
      if (kept.length > 0) return kept;
      return itemStats.length > 0 ? [itemStats[0].name] : [];
    });
    setPickerItem((prev) =>
      validNames.has(prev)
        ? prev
        : itemStats[1]?.name ?? itemStats[0]?.name ?? ''
    );
  }, [itemStats]);

  const visibleDecisions = useMemo(() => {
    if (selectedCategory === 'all') return decisions;
    return decisions.filter((d) => d.category === selectedCategory);
  }, [decisions, selectedCategory]);

  const recommendations = useMemo(
    () => getCartRecommendations(cartItems, rules, itemStats),
    [cartItems, rules, itemStats]
  );

  const handleAddToCart = (item: string) => {
    if (!item || cartItems.includes(item)) return;
    setCartItems((prev) => [...prev, item]);
  };

  return (
    <div className="space-y-8">
      {/* Strategic Decisions Board */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Centro de Toma de Decisiones Comerciales
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Recomendaciones accionables calculadas directamente sobre Soporte, Confianza y Lift
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todas ({decisions.length})
            </button>
            {(Object.keys(CATEGORY_META) as DecisionCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {CATEGORY_META[cat].label}
              </button>
            ))}
          </div>
        </div>

        {visibleDecisions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm font-medium text-slate-800">
              No hay decisiones disponibles con los umbrales actuales
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ajusta los acotamientos de Soporte, Confianza o Lift para generar reglas suficientes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleDecisions.map((decision) => {
              const meta = CATEGORY_META[decision.category];
              const Icon = meta.icon;
              return (
                <article
                  key={decision.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-medium text-blue-700">
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                      <span>Prioridad {decision.priority}</span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 text-balance">
                      {decision.title}
                    </h3>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Acción recomendada:</strong>{' '}
                      {decision.action}
                    </p>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      {decision.rationale}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 truncate max-w-[230px]">
                      {decision.ruleLabel}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      Sop {(decision.support * 100).toFixed(1)}% · Conf{' '}
                      {(decision.confidence * 100).toFixed(1)}% · Lift{' '}
                      {decision.lift.toFixed(2)}×
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Cross-Selling Cart Simulator */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Simulador de Recomendación en Carrito (Venta Conjunta)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Agrega productos a la cesta actual para probar qué sugeriría el motor Apriori en punto de venta
            </p>
          </div>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={() => setCartItems([])}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Vaciar carrito</span>
            </button>
          )}
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Current Basket */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <select
                aria-label="Seleccionar producto para agregar al carrito"
                value={pickerItem}
                onChange={(e) => setPickerItem(e.target.value)}
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              >
                {itemStats.map((stat) => (
                  <option key={stat.name} value={stat.name}>
                    {stat.name} (Soporte {(stat.support * 100).toFixed(1)}%)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleAddToCart(pickerItem)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Agregar</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">
                Productos en la cesta simulada ({cartItems.length})
              </p>
              {cartItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 border border-dashed border-slate-200 rounded-lg text-center">
                  Carrito vacío. Agrega un producto arriba para activar las reglas de asociación.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {cartItems.map((item) => (
                    <div
                      key={item}
                      className="px-3.5 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-900">{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCartItems((prev) => prev.filter((x) => x !== item))
                        }
                        className="text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Apriori Recommendations */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700">
              Sugerencias del Sistema de Recomendación
            </p>
            {recommendations.length === 0 ? (
              <div className="p-6 border border-slate-200 rounded-lg text-center text-xs text-slate-500">
                No existen reglas activas desde la combinación actual. Reduce los acotamientos o prueba otro producto.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {recommendations.slice(0, 6).map((rec) => (
                  <div
                    key={rec.product}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        {rec.product}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {rec.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
                        {(rec.confidence * 100).toFixed(0)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(rec.product)}
                        disabled={cartItems.includes(rec.product)}
                        className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-40 rounded-md cursor-pointer"
                      >
                        + Añadir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
