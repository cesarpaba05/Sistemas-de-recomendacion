import {
  AprioriOutput,
  AprioriParams,
  AssociationRule,
  FrequentItemset,
  ItemStat,
  Transaction,
} from '../types/apriori';

const EPS = 1e-9;
const MAX_CANDIDATES_PER_LEVEL = 4500;

function makeKey(items: string[]): string {
  return items.join('\u0001');
}

function getNonEmptyProperSubsets(items: string[]): string[][] {
  const n = items.length;
  const subsets: string[][] = [];
  const total = (1 << n) - 1;
  for (let mask = 1; mask < total; mask++) {
    const sub: string[] = [];
    for (let i = 0; i < n; i++) {
      if ((mask & (1 << i)) !== 0) {
        sub.push(items[i]);
      }
    }
    subsets.push(sub);
  }
  return subsets;
}

export function getItemStats(transactions: Transaction[]): ItemStat[] {
  const n = transactions.length;
  if (n === 0) return [];

  const counts = new Map<string, number>();
  const basketSum = new Map<string, number>();

  for (const tx of transactions) {
    const unique = Array.from(new Set(tx.items));
    for (const item of unique) {
      counts.set(item, (counts.get(item) ?? 0) + 1);
      basketSum.set(item, (basketSum.get(item) ?? 0) + unique.length);
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({
      name,
      count,
      support: count / n,
      avgBasketSize: (basketSum.get(name) ?? 0) / count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function runApriori(
  transactions: Transaction[],
  params: AprioriParams
): AprioriOutput {
  const t0 = performance.now();
  const n = transactions.length;

  if (n === 0) {
    return {
      frequentItemsets: [],
      rules: [],
      totalTransactions: 0,
      uniqueItemsCount: 0,
      avgBasketSize: 0,
      levelCounts: {},
      executionMs: 0,
    };
  }

  // Normalize each transaction into a sorted deduplicated set
  const normalizedBaskets: Set<string>[] = [];
  const allUniqueItems = new Set<string>();
  let totalItemsAcrossBaskets = 0;

  for (const tx of transactions) {
    const set = new Set<string>();
    for (const raw of tx.items) {
      const cleaned = raw.trim();
      if (cleaned) {
        set.add(cleaned);
        allUniqueItems.add(cleaned);
      }
    }
    if (set.size > 0) {
      normalizedBaskets.push(set);
      totalItemsAcrossBaskets += set.size;
    }
  }

  const totalTx = normalizedBaskets.length;
  if (totalTx === 0) {
    return {
      frequentItemsets: [],
      rules: [],
      totalTransactions: 0,
      uniqueItemsCount: 0,
      avgBasketSize: 0,
      levelCounts: {},
      executionMs: 0,
    };
  }

  // L1: count 1-itemsets
  const itemCounts = new Map<string, number>();
  for (const basket of normalizedBaskets) {
    for (const item of basket) {
      itemCounts.set(item, (itemCounts.get(item) ?? 0) + 1);
    }
  }

  const supportMap = new Map<string, number>();
  const countMap = new Map<string, number>();
  const frequentItemsets: FrequentItemset[] = [];
  const levelCounts: Record<number, number> = {};

  const l1Items: string[][] = [];
  const sortedItemNames = Array.from(itemCounts.keys()).sort((a, b) =>
    a.localeCompare(b)
  );

  for (const item of sortedItemNames) {
    const count = itemCounts.get(item) ?? 0;
    const support = count / totalTx;
    if (support + EPS >= params.minSupport) {
      const arr = [item];
      const key = makeKey(arr);
      l1Items.push(arr);
      supportMap.set(key, support);
      countMap.set(key, count);
      frequentItemsets.push({
        items: arr,
        key,
        k: 1,
        count,
        support,
      });
    }
  }

  levelCounts[1] = l1Items.length;

  let currentLevel = l1Items;
  let k = 2;
  let truncated = false;
  const maxLen = Math.max(2, Math.min(4, params.maxRuleLength));

  while (currentLevel.length > 1 && k <= maxLen) {
    const prevKeySet = new Set(currentLevel.map((arr) => makeKey(arr)));
    const candidateMap = new Map<string, string[]>();

    // Apriori Join + Prune step
    outer: for (let i = 0; i < currentLevel.length; i++) {
      for (let j = i + 1; j < currentLevel.length; j++) {
        const a = currentLevel[i];
        const b = currentLevel[j];

        // Check if first k-2 items match
        let prefixMatch = true;
        for (let p = 0; p < k - 2; p++) {
          if (a[p] !== b[p]) {
            prefixMatch = false;
            break;
          }
        }
        if (!prefixMatch) continue;

        const candidate = [...a, b[k - 2]].sort((x, y) => x.localeCompare(y));
        const candKey = makeKey(candidate);
        if (candidateMap.has(candKey)) continue;

        // Prune: every (k-1) subset must be in L_{k-1}
        let allSubsetsFrequent = true;
        for (let skip = 0; skip < candidate.length; skip++) {
          const subset = candidate.filter((_, idx) => idx !== skip);
          if (!prevKeySet.has(makeKey(subset))) {
            allSubsetsFrequent = false;
            break;
          }
        }

        if (allSubsetsFrequent) {
          candidateMap.set(candKey, candidate);
          if (candidateMap.size >= MAX_CANDIDATES_PER_LEVEL) {
            truncated = true;
            break outer;
          }
        }
      }
    }

    if (candidateMap.size === 0) break;

    const candidates = Array.from(candidateMap.values());
    const candidateCounts = new Array<number>(candidates.length).fill(0);

    for (const basket of normalizedBaskets) {
      if (basket.size < k) continue;
      for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
        const cand = candidates[cIdx];
        let present = true;
        for (let m = 0; m < cand.length; m++) {
          if (!basket.has(cand[m])) {
            present = false;
            break;
          }
        }
        if (present) {
          candidateCounts[cIdx]++;
        }
      }
    }

    const nextLevel: string[][] = [];
    for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
      const count = candidateCounts[cIdx];
      const support = count / totalTx;
      if (support + EPS >= params.minSupport) {
        const cand = candidates[cIdx];
        const key = makeKey(cand);
        nextLevel.push(cand);
        supportMap.set(key, support);
        countMap.set(key, count);
        frequentItemsets.push({
          items: cand,
          key,
          k,
          count,
          support,
        });
      }
    }

    levelCounts[k] = nextLevel.length;
    currentLevel = nextLevel;
    k++;
  }

  // Generate association rules from frequent itemsets with k >= 2
  const rules: AssociationRule[] = [];
  const filterQuery = params.filterProduct.trim().toLowerCase();

  for (const itemset of frequentItemsets) {
    if (itemset.k < 2) continue;

    const subsets = getNonEmptyProperSubsets(itemset.items);
    for (const antecedent of subsets) {
      const antecedentSet = new Set(antecedent);
      const consequent = itemset.items.filter((x) => !antecedentSet.has(x));

      const antKey = makeKey(antecedent);
      const consKey = makeKey(consequent);

      const supportAnt = supportMap.get(antKey);
      const supportCons = supportMap.get(consKey);
      const countAnt = countMap.get(antKey) ?? 0;
      const countCons = countMap.get(consKey) ?? 0;

      if (!supportAnt || !supportCons) continue;

      const confidence = itemset.support / supportAnt;
      const lift = confidence / supportCons;
      const leverage = itemset.support - supportAnt * supportCons;
      const conviction =
        confidence >= 1 - EPS
          ? 99.99
          : Math.min(99.99, (1 - supportCons) / Math.max(EPS, 1 - confidence));

      if (
        confidence + EPS >= params.minConfidence &&
        lift + EPS >= params.minLift
      ) {
        // Apply product filter if active
        if (filterQuery) {
          const inAnt = antecedent.some((p) =>
            p.toLowerCase().includes(filterQuery)
          );
          const inCons = consequent.some((p) =>
            p.toLowerCase().includes(filterQuery)
          );
          if (params.filterRole === 'antecedent' && !inAnt) continue;
          if (params.filterRole === 'consequent' && !inCons) continue;
          if (params.filterRole === 'both' && !inAnt && !inCons) continue;
        }

        // Transparent composite score combining normalized Lift, Confidence, and Support
        const normLift = Math.min(lift / 4, 1.5);
        const score = Number(
          (confidence * 0.45 + Math.min(itemset.support * 2.5, 1) * 0.2 + (normLift / 1.5) * 0.35).toFixed(4)
        );

        rules.push({
          id: `${antecedent.join('+')}->${consequent.join('+')}`,
          antecedent,
          consequent,
          antecedentCount: countAnt,
          consequentCount: countCons,
          pairCount: itemset.count,
          support: itemset.support,
          supportAntecedent: supportAnt,
          supportConsequent: supportCons,
          confidence,
          lift,
          leverage,
          conviction,
          score,
        });
      }
    }
  }

  rules.sort((a, b) => b.score - a.score || b.lift - a.lift || b.confidence - a.confidence);

  const t1 = performance.now();

  return {
    frequentItemsets,
    rules,
    totalTransactions: totalTx,
    uniqueItemsCount: allUniqueItems.size,
    avgBasketSize: totalItemsAcrossBaskets / totalTx,
    levelCounts,
    truncated,
    executionMs: Math.round((t1 - t0) * 10) / 10,
  };
}

export interface CartRecommendation {
  product: string;
  confidence: number;
  lift: number;
  support: number;
  triggeredBy: string[];
  reason: string;
}

export function getCartRecommendations(
  cartItems: string[],
  rules: AssociationRule[],
  itemStats: ItemStat[]
): CartRecommendation[] {
  if (cartItems.length === 0) {
    return itemStats.slice(0, 5).map((stat) => ({
      product: stat.name,
      confidence: stat.support,
      lift: 1,
      support: stat.support,
      triggeredBy: [],
      reason: `Producto ancla presente en el ${(stat.support * 100).toFixed(1)}% de las transacciones.`,
    }));
  }

  const cartSet = new Set(cartItems);
  const candidateMap = new Map<string, CartRecommendation>();

  for (const rule of rules) {
    const allAntInCart = rule.antecedent.every((item) => cartSet.has(item));
    if (!allAntInCart) continue;

    for (const consItem of rule.consequent) {
      if (cartSet.has(consItem)) continue;

      const existing = candidateMap.get(consItem);
      if (
        !existing ||
        rule.lift * rule.confidence > existing.lift * existing.confidence
      ) {
        candidateMap.set(consItem, {
          product: consItem,
          confidence: rule.confidence,
          lift: rule.lift,
          support: rule.support,
          triggeredBy: rule.antecedent,
          reason: `Regla ${rule.antecedent.join(' + ')} → ${consItem} (Confianza ${(rule.confidence * 100).toFixed(1)}%, Lift ${rule.lift.toFixed(2)}×).`,
        });
      }
    }
  }

  return Array.from(candidateMap.values()).sort(
    (a, b) => b.lift * b.confidence - a.lift * a.confidence
  );
}
