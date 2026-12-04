import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTab,
  AprioriParams,
  DatasetMeta,
  Transaction,
} from './types/apriori';
import { getItemStats, runApriori } from './engine/apriori';
import {
  parseCsvOrTxtContent,
  parseUploadedFile,
} from './engine/fileParser';
import {
  generateSyntheticDataset,
  SyntheticConfig,
} from './engine/syntheticGenerator';
import { generateStrategicDecisions } from './engine/decisionEngine';
import { TopBar } from './components/TopBar';
import { ControlSidebar } from './components/ControlSidebar';
import { OverviewView } from './components/OverviewView';
import { TransactionsView } from './components/TransactionsView';
import { RulesRankingView } from './components/RulesRankingView';
import { NetworkGraph } from './components/NetworkGraph';
import { DecisionsView } from './components/DecisionsView';

const FALLBACK_SAMPLE_CSV = `Transaccion,Producto
1,Leche
1,Huevos
1,Pan
1,Mantequilla
2,Salchichas
2,Harina
2,Leche
2,Catsup
3,Mermerlada
3,Mantequilla
3,Catsup
3,Salchichas
4,Pan
4,Leche
4,Mantequilla
5,Mantequilla
5,Pan
5,Galletas
6,Galletas
6,Pan
6,Mantequilla
6,Leche
7,Leche
7,Galletas
8,Pan
8,Leche
8,Mantequilla
9,Huevos
9,Pan
9,Mantequilla
9,Galletas
10,Leche
10,Mantequilla
10,Pan
11,Mantequilla
11,Pan
11,Leche
12,Leche
12,Atun
12,Pan
12,Galletas
12,Catsup`;

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    return parseCsvOrTxtContent(FALLBACK_SAMPLE_CSV, 'DatosCompras_9d948b90.csv')
      .transactions;
  });
  const [datasetMeta, setDatasetMeta] = useState<DatasetMeta>({
    name: 'DatosCompras_9d948b90.csv',
    source: 'sample',
    sector: 'Supermercado (Muestra)',
    format: 'CSV',
    parseMode: 'long',
    rowCount: 42,
    notes: 'Base transaccional inicial agrupada por ID de transacción.',
  });
  const [fileError, setFileError] = useState<string | null>(null);
  const [params, setParams] = useState<AprioriParams>({
    minSupport: 0.2,
    minConfidence: 0.5,
    minLift: 1.0,
    maxRuleLength: 3,
    filterProduct: '',
    filterRole: 'both',
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadSampleCsv = async () => {
    setFileError(null);
    try {
      const res = await fetch('/assets/aistudio/DatosCompras_9d948b90.csv');
      if (res.ok) {
        const text = await res.text();
        const parsed = parseCsvOrTxtContent(text, 'DatosCompras_9d948b90.csv');
        setTransactions(parsed.transactions);
        setDatasetMeta({
          ...parsed.meta,
          source: 'sample',
          sector: 'Supermercado (Muestra)',
        });
        setParams((prev) => ({
          ...prev,
          minSupport: 0.2,
          minConfidence: 0.5,
          minLift: 1.0,
          filterProduct: '',
        }));
        return;
      }
    } catch {
      // Fallback to embedded sample if static fetch is unavailable
    }
    const parsed = parseCsvOrTxtContent(
      FALLBACK_SAMPLE_CSV,
      'DatosCompras_9d948b90.csv'
    );
    setTransactions(parsed.transactions);
    setDatasetMeta({
      ...parsed.meta,
      source: 'sample',
      sector: 'Supermercado (Muestra)',
    });
  };

  useEffect(() => {
    loadSampleCsv();
  }, []);

  const handleFileSelect = async (file: File) => {
    setFileError(null);
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.transactions.length === 0) {
        throw new Error('No se detectaron transacciones válidas en el archivo.');
      }
      setTransactions(parsed.transactions);
      setDatasetMeta(parsed.meta);
      // Adjust default minSupport sensibly if dataset is larger
      setParams((prev) => ({
        ...prev,
        minSupport: parsed.transactions.length > 40 ? 0.12 : 0.2,
        filterProduct: '',
      }));
    } catch (err) {
      setFileError(
        err instanceof Error
          ? err.message
          : 'No se pudo interpretar el archivo seleccionado.'
      );
    }
  };

  const handleGenerateSynthetic = (config: SyntheticConfig) => {
    setFileError(null);
    const generated = generateSyntheticDataset(config);
    setTransactions(generated.transactions);
    setDatasetMeta(generated.meta);
    setParams((prev) => ({
      ...prev,
      minSupport: 0.12,
      minConfidence: 0.45,
      minLift: 1.05,
      filterProduct: '',
    }));
  };

  const itemStats = useMemo(() => getItemStats(transactions), [transactions]);

  const aprioriOutput = useMemo(
    () => runApriori(transactions, params),
    [transactions, params]
  );

  const decisions = useMemo(
    () =>
      generateStrategicDecisions(
        aprioriOutput.rules,
        aprioriOutput.frequentItemsets,
        itemStats,
        datasetMeta.sector
      ),
    [
      aprioriOutput.rules,
      aprioriOutput.frequentItemsets,
      itemStats,
      datasetMeta.sector,
    ]
  );

  const handleFilterByProduct = (product: string) => {
    setParams((prev) => ({
      ...prev,
      filterProduct: product,
      filterRole: 'both',
    }));
    setActiveTab('rules');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <ControlSidebar
            datasetMeta={datasetMeta}
            params={params}
            onParamsChange={setParams}
            onFileSelect={handleFileSelect}
            onLoadSampleCsv={loadSampleCsv}
            onGenerateSynthetic={handleGenerateSynthetic}
            fileError={fileError}
            fileInputRef={fileInputRef}
          />

          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* KPI Summary Strip */}
            <section
              aria-label="Resumen cuantitativo del análisis"
              className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
            >
              <div className="p-4">
                <p className="text-xs text-slate-500">Transacciones (N)</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                  {aprioriOutput.totalTransactions}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                  {aprioriOutput.avgBasketSize.toFixed(1)} ítems / cesta
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">Productos únicos</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                  {aprioriOutput.uniqueItemsCount}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {itemStats[0] ? `Líder: ${itemStats[0].name}` : 'Sin datos'}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">Conjuntos frecuentes</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                  {aprioriOutput.frequentItemsets.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                  Soporte &ge; {(params.minSupport * 100).toFixed(0)}%
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">Reglas activas</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-blue-700 mt-1">
                  {aprioriOutput.rules.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                  Conf &ge; {(params.minConfidence * 100).toFixed(0)}% · Lift &ge;{' '}
                  {params.minLift.toFixed(2)}×
                </p>
              </div>
            </section>

            {aprioriOutput.truncated && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-amber-900">
                Se alcanzó el límite de candidatos frecuentes por nivel para mantener la respuesta en tiempo real. Aumenta el Soporte mínimo para obtener una exploración exhaustiva.
              </div>
            )}

            {/* Active Workspace View */}
            {activeTab === 'overview' && (
              <OverviewView
                transactions={transactions}
                rules={aprioriOutput.rules}
                itemStats={itemStats}
                decisions={decisions}
                onNavigateTab={setActiveTab}
                onFilterByProduct={handleFilterByProduct}
              />
            )}

            {activeTab === 'transactions' && (
              <TransactionsView
                transactions={transactions}
                itemStats={itemStats}
                datasetMeta={datasetMeta}
                onFilterByProduct={handleFilterByProduct}
              />
            )}

            {activeTab === 'rules' && (
              <RulesRankingView
                rules={aprioriOutput.rules}
                frequentItemsets={aprioriOutput.frequentItemsets}
                transactions={transactions}
                levelCounts={aprioriOutput.levelCounts}
                executionMs={aprioriOutput.executionMs}
              />
            )}

            {activeTab === 'graph' && (
              <section className="space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Grafo Interactivo de Asociaciones
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Visualización dirigida de reglas de recomendación. Arrastra los nodos, alterna entre fuerza y diseño circular o haz clic para inspeccionar conexiones.
                  </p>
                </div>
                <NetworkGraph
                  rules={aprioriOutput.rules}
                  itemStats={itemStats}
                  onSelectProductFilter={handleFilterByProduct}
                />
              </section>
            )}

            {activeTab === 'decisions' && (
              <DecisionsView
                decisions={decisions}
                rules={aprioriOutput.rules}
                itemStats={itemStats}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
