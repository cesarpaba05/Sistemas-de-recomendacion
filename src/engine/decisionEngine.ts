import {
  AssociationRule,
  FrequentItemset,
  ItemStat,
  StrategicDecision,
} from '../types/apriori';

export function generateStrategicDecisions(
  rules: AssociationRule[],
  frequentItemsets: FrequentItemset[],
  itemStats: ItemStat[],
  sectorLabel: string
): StrategicDecision[] {
  const decisions: StrategicDecision[] = [];
  if (rules.length === 0) return decisions;

  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  // 1. OFERTA DE PRODUCTOS (Descuentos estratégicos / Gancho)
  // High Lift + decent Support: discount the antecedent slightly or offer 2x1 conditional on consequent
  const byOfferFit = [...rules].sort(
    (a, b) => b.support * b.lift - a.support * a.lift
  );
  const offerRule = byOfferFit[0];
  if (offerRule) {
    const ant = offerRule.antecedent.join(' + ');
    const cons = offerRule.consequent.join(' + ');
    decisions.push({
      id: `oferta-${offerRule.id}`,
      category: 'oferta',
      title: `Promoción combinada sobre ${ant} y ${cons}`,
      ruleLabel: `${ant} → ${cons}`,
      support: offerRule.support,
      confidence: offerRule.confidence,
      lift: offerRule.lift,
      priority: 'Alta',
      action: `Aplicar descuento de 10–15% en ${cons} al registrar ${ant} en el mismo ticket, o lanzar precio paquete temporal.`,
      rationale: `Ambas líneas coinciden en el ${pct(offerRule.support)} de las compras totales con una probabilidad condicionada de ${pct(offerRule.confidence)} y Lift de ${offerRule.lift.toFixed(2)}× en ${sectorLabel}.`,
    });
  }

  if (byOfferFit[1]) {
    const r = byOfferFit[1];
    const ant = r.antecedent.join(' + ');
    const cons = r.consequent.join(' + ');
    decisions.push({
      id: `oferta-2-${r.id}`,
      category: 'oferta',
      title: `Producto gancho en ${ant}`,
      ruleLabel: `${ant} → ${cons}`,
      support: r.support,
      confidence: r.confidence,
      lift: r.lift,
      priority: 'Media',
      action: `Posicionar ${ant} en campaña promocional de atracción manteniendo el margen completo en ${cons}.`,
      rationale: `Quienes compran ${ant} adquieren ${cons} en el ${pct(r.confidence)} de los casos, compensando la rebaja inicial con ticket promedio mayor.`,
    });
  }

  // 2. UBICACIÓN EN TIENDA / CATÁLOGO (Layout y Adyacencia)
  const highConfRules = [...rules].sort(
    (a, b) => b.confidence - a.confidence || b.lift - a.lift
  );
  const layoutRule = highConfRules[0];
  if (layoutRule) {
    const ant = layoutRule.antecedent.join(' + ');
    const cons = layoutRule.consequent.join(' + ');
    const isStaplePair = layoutRule.support >= 0.35;
    decisions.push({
      id: `ubicacion-${layoutRule.id}`,
      category: 'ubicacion',
      title: isStaplePair
        ? `Separación estratégica de anclas (${ant} / ${cons})`
        : `Exhibición adyacente en cabecera (${ant} + ${cons})`,
      ruleLabel: `${ant} → ${cons}`,
      support: layoutRule.support,
      confidence: layoutRule.confidence,
      lift: layoutRule.lift,
      priority: 'Alta',
      action: isStaplePair
        ? `Ubicar ${ant} y ${cons} en pasillos distantes con exhibidores intermedios de impulso para maximizar el recorrido en tienda.`
        : `Colocar ${cons} en exhibidor secundario o cabecera inmediata junto a ${ant} para capturar compra por conveniencia.`,
      rationale: isStaplePair
        ? `Al tener un soporte elevado (${pct(layoutRule.support)}) y confianza de ${pct(layoutRule.confidence)}, el cliente buscará ambos productos de forma deliberada.`
        : `La relación directa alcanza ${pct(layoutRule.confidence)} de confianza (Lift ${layoutRule.lift.toFixed(2)}×), ideal para compra visual por proximidad.`,
    });
  }

  // 3. INNOVACIONES (Kits pre-empacados / Nuevos packs de 3+ productos o alto Lift)
  const multiItemsets = frequentItemsets
    .filter((f) => f.k >= 3)
    .sort((a, b) => b.support - a.support);

  if (multiItemsets.length > 0) {
    const topTriple = multiItemsets[0];
    const matchingRule =
      rules.find((r) =>
        [...r.antecedent, ...r.consequent].every((it) =>
          topTriple.items.includes(it)
        )
      ) ?? rules[0];

    decisions.push({
      id: `innovacion-kit-${topTriple.key}`,
      category: 'innovacion',
      title: `Creación de Kit Pre-armado (${topTriple.items.slice(0, 3).join(' + ')})`,
      ruleLabel: topTriple.items.join(' + '),
      support: topTriple.support,
      confidence: matchingRule.confidence,
      lift: matchingRule.lift,
      priority: 'Alta',
      action: `Diseñar un SKU empaquetado o suscripción recurrente que integre ${topTriple.items.join(', ')} bajo un único código de compra rápida.`,
      rationale: `Es la combinación múltiple de ${topTriple.k} productos más frecuente (${pct(topTriple.support)} de las cestas), validando demanda natural para un paquete listo para llevar.`,
    });
  } else {
    const topLift = [...rules].sort((a, b) => b.lift - a.lift)[0];
    if (topLift) {
      decisions.push({
        id: `innovacion-nicho-${topLift.id}`,
        category: 'innovacion',
        title: `Lanzamiento de paquete temático ${topLift.antecedent.join(' + ')}`,
        ruleLabel: `${topLift.antecedent.join(' + ')} → ${topLift.consequent.join(' + ')}`,
        support: topLift.support,
        confidence: topLift.confidence,
        lift: topLift.lift,
        priority: 'Media',
        action: `Empaquetar edición limitada combinando ${topLift.antecedent.join(', ')} con ${topLift.consequent.join(', ')} y medir adopción en canal digital.`,
        rationale: `Presenta el mayor Lift del análisis (${topLift.lift.toFixed(2)}×), señalando una afinidad de uso muy superior al azar.`,
      });
    }
  }

  // 4. VENTAS CONJUNTAS (Cross-Selling en POS y E-commerce)
  const crossRules = [...rules].sort((a, b) => b.score - a.score);
  const crossPrimary = crossRules[0];
  if (crossPrimary) {
    const ant = crossPrimary.antecedent.join(' + ');
    const cons = crossPrimary.consequent.join(' + ');
    decisions.push({
      id: `venta-conjunta-${crossPrimary.id}`,
      category: 'venta_conjunta',
      title: `Disparador de recomendación automática en caja / carrito`,
      ruleLabel: `${ant} → ${cons}`,
      support: crossPrimary.support,
      confidence: crossPrimary.confidence,
      lift: crossPrimary.lift,
      priority: 'Alta',
      action: `Configurar sugerencia en POS y checkout digital: cuando el cliente agregue ${ant}, sugerir inmediatamente ${cons}.`,
      rationale: `Regla líder en equilibrio global (Confianza ${pct(crossPrimary.confidence)}, Lift ${crossPrimary.lift.toFixed(2)}×, Soporte ${pct(crossPrimary.support)}).`,
    });
  }

  // 5. MOVIMIENTO DE INVENTARIO (Arrastre de productos de baja rotación mediante anclas)
  const statMap = new Map(itemStats.map((s) => [s.name, s]));
  const inventoryCandidate = [...rules]
    .filter((r) => r.lift >= 1.1)
    .sort((a, b) => {
      const aConsSup = statMap.get(a.consequent[0])?.support ?? a.supportConsequent;
      const bConsSup = statMap.get(b.consequent[0])?.support ?? b.supportConsequent;
      // Prefer high antecedent support (anchor) dragging lower consequent support (slower mover) with strong lift
      const aDrag = (a.supportAntecedent / Math.max(0.05, aConsSup)) * a.lift;
      const bDrag = (b.supportAntecedent / Math.max(0.05, bConsSup)) * b.lift;
      return bDrag - aDrag;
    })[0];

  if (inventoryCandidate) {
    const ant = inventoryCandidate.antecedent.join(' + ');
    const cons = inventoryCandidate.consequent.join(' + ');
    decisions.push({
      id: `inventario-${inventoryCandidate.id}`,
      category: 'inventario',
      title: `Aceleración de rotación para ${cons} mediante ancla ${ant}`,
      ruleLabel: `${ant} → ${cons}`,
      support: inventoryCandidate.support,
      confidence: inventoryCandidate.confidence,
      lift: inventoryCandidate.lift,
      priority: 'Alta',
      action: `Vincular el stock de ${cons} (soporte individual ${pct(inventoryCandidate.supportConsequent)}) a la reposición y exhibición prioritaria de ${ant} (soporte ${pct(inventoryCandidate.supportAntecedent)}).`,
      rationale: `Cada ruptura de inventario en ${ant} impactará directamente la salida de ${cons} (Lift ${inventoryCandidate.lift.toFixed(2)}×); sincronizar pedidos de compra entre ambos SKU.`,
    });
  }

  return decisions;
}
