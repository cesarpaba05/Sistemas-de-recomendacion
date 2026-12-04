export interface Transaction {
  id: string;
  items: string[];
}

export interface DatasetMeta {
  name: string;
  source: 'sample' | 'file' | 'synthetic';
  sector: string;
  format: string;
  parseMode: 'long' | 'wide' | 'binary' | 'json';
  rowCount: number;
  notes?: string;
}

export interface FrequentItemset {
  items: string[];
  key: string;
  k: number;
  count: number;
  support: number;
}

export interface AssociationRule {
  id: string;
  antecedent: string[];
  consequent: string[];
  antecedentCount: number;
  consequentCount: number;
  pairCount: number;
  support: number;
  supportAntecedent: number;
  supportConsequent: number;
  confidence: number;
  lift: number;
  leverage: number;
  conviction: number;
  score: number;
}

export interface AprioriParams {
  minSupport: number;
  minConfidence: number;
  minLift: number;
  maxRuleLength: number;
  filterProduct: string;
  filterRole: 'both' | 'antecedent' | 'consequent';
}

export interface AprioriOutput {
  frequentItemsets: FrequentItemset[];
  rules: AssociationRule[];
  totalTransactions: number;
  uniqueItemsCount: number;
  avgBasketSize: number;
  levelCounts: Record<number, number>;
  truncated?: boolean;
  executionMs: number;
}

export interface ItemStat {
  name: string;
  count: number;
  support: number;
  avgBasketSize: number;
}

export type DecisionCategory =
  | 'oferta'
  | 'ubicacion'
  | 'innovacion'
  | 'venta_conjunta'
  | 'inventario';

export interface StrategicDecision {
  id: string;
  category: DecisionCategory;
  title: string;
  ruleLabel: string;
  support: number;
  confidence: number;
  lift: number;
  action: string;
  rationale: string;
  priority: 'Alta' | 'Media' | 'Complementaria';
}

export type ActiveTab =
  | 'overview'
  | 'transactions'
  | 'rules'
  | 'graph'
  | 'decisions';

export type RuleSortField =
  | 'score'
  | 'lift'
  | 'confidence'
  | 'support'
  | 'leverage';
