import React, { useState } from 'react';
import {
  FileSpreadsheet,
  SlidersHorizontal,
  Sparkles,
  RotateCcw,
  Upload,
  Search,
  X,
} from 'lucide-react';
import { AprioriParams, DatasetMeta } from '../types/apriori';
import { SECTOR_TEMPLATES, SyntheticConfig } from '../engine/syntheticGenerator';

interface ControlSidebarProps {
  datasetMeta: DatasetMeta;
  params: AprioriParams;
  onParamsChange: (next: AprioriParams) => void;
  onFileSelect: (file: File) => void;
  onLoadSampleCsv: () => void;
  onGenerateSynthetic: (config: SyntheticConfig) => void;
  fileError: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  datasetMeta,
  params,
  onParamsChange,
  onFileSelect,
  onLoadSampleCsv,
  onGenerateSynthetic,
  fileError,
  fileInputRef,
}) => {
  const [sectorId, setSectorId] = useState<string>('supermercado');
  const [txCount, setTxCount] = useState<number>(150);
  const [avgBasket, setAvgBasket] = useState<number>(4);
  const [noiseLevel, setNoiseLevel] = useState<number>(0.2);
  const [customSectorName, setCustomSectorName] = useState<string>('Librería Técnica');
  const [customItemsText, setCustomItemsText] = useState<string>(
    'Cuaderno, Pluma Gel, Marcatextos, Calculadora, Mochila, Regla Acero, Post-it, Carpeta'
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelect(file);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const customItems = customItemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onGenerateSynthetic({
      sectorId,
      transactionCount: txCount,
      avgBasketSize: avgBasket,
      noiseLevel,
      customSectorName,
      customItems,
    });
  };

  const handleResetConstraints = () => {
    onParamsChange({
      minSupport: 0.15,
      minConfidence: 0.5,
      minLift: 1.0,
      maxRuleLength: 3,
      filterProduct: '',
      filterRole: 'both',
    });
  };

  return (
    <aside className="w-full lg:w-[304px] shrink-0 space-y-6">
      {/* Hidden input shared with TopBar upload trigger */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.txt,.tsv,.xlsx,.xls,.ods,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelect(f);
          e.currentTarget.value = '';
        }}
      />

      {/* Section 1: Data Ingestion */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Fuente de Datos
          </h2>
          <button
            type="button"
            onClick={onLoadSampleCsv}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Restaurar CSV base
          </button>
        </div>

        <div className="text-xs text-slate-600 space-y-0.5">
          <p className="font-medium text-slate-800 truncate" title={datasetMeta.name}>
            {datasetMeta.name}
          </p>
          <p className="text-slate-500">
            {datasetMeta.sector} · {datasetMeta.format}
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`border border-dashed rounded-lg p-3.5 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 hover:border-slate-400 bg-slate-50/60'
          }`}
        >
          <Upload className="w-4 h-4 mx-auto text-slate-500 mb-1.5" aria-hidden="true" />
          <p className="text-xs font-medium text-slate-800">
            Arrastrar o seleccionar archivo
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            CSV, TXT, TSV, Excel (.xlsx/.xls) o JSON
          </p>
        </div>

        {fileError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {fileError}
          </p>
        )}
      </section>

      {/* Section 2: Synthetic Generator by Sector */}
      <section className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <FileSpreadsheet className="w-4 h-4 text-slate-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Generador por Sector
          </h2>
        </div>

        <form onSubmit={handleGenerate} className="space-y-3.5">
          <div>
            <label
              htmlFor="sector-select"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Sector comercial
            </label>
            <select
              id="sector-select"
              value={sectorId}
              onChange={(e) => setSectorId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700"
            >
              {SECTOR_TEMPLATES.map((sector) => (
                <option key={sector.id} value={sector.id}>
                  {sector.label}
                </option>
              ))}
              <option value="custom">Sector Personalizado</option>
            </select>
          </div>

          {sectorId === 'custom' && (
            <div className="space-y-2.5 pt-1">
              <div>
                <label
                  htmlFor="custom-sector-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nombre del sector
                </label>
                <input
                  id="custom-sector-name"
                  type="text"
                  value={customSectorName}
                  onChange={(e) => setCustomSectorName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-items"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Catálogo (separado por comas)
                </label>
                <textarea
                  id="custom-items"
                  rows={2}
                  value={customItemsText}
                  onChange={(e) => setCustomItemsText(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-count-input"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Transacciones
              </label>
              <input
                id="tx-count-input"
                type="number"
                min={10}
                max={2000}
                step={10}
                value={txCount}
                onChange={(e) => setTxCount(Number(e.target.value) || 50)}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
            <div>
              <label
                htmlFor="basket-size-input"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Ítems promedio
              </label>
              <input
                id="basket-size-input"
                type="number"
                min={2}
                max={8}
                value={avgBasket}
                onChange={(e) => setAvgBasket(Number(e.target.value) || 3)}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="noise-slider" className="font-medium text-slate-700">
                Variabilidad aleatoria
              </label>
              <span className="font-mono tabular-nums text-slate-600">
                {Math.round(noiseLevel * 100)}%
              </span>
            </div>
            <input
              id="noise-slider"
              type="range"
              min={0.05}
              max={0.45}
              step={0.05}
              value={noiseLevel}
              onChange={(e) => setNoiseLevel(Number(e.target.value))}
              className="w-full apriori-slider"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>Generar Data Sintética</span>
          </button>
        </form>
      </section>

      {/* Section 3: Apriori Constraints (Acotamientos) */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              Acotamientos Apriori
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetConstraints}
            title="Restablecer acotamientos"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reiniciar</span>
          </button>
        </div>

        {/* Min Support */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="min-support" className="font-medium text-slate-700">
              Soporte mínimo
            </label>
            <span className="font-mono tabular-nums font-medium text-blue-700">
              {(params.minSupport * 100).toFixed(0)}% ({params.minSupport.toFixed(2)})
            </span>
          </div>
          <input
            id="min-support"
            type="range"
            min={0.02}
            max={0.8}
            step={0.01}
            value={params.minSupport}
            onChange={(e) =>
              onParamsChange({ ...params, minSupport: Number(e.target.value) })
            }
            className="w-full apriori-slider"
          />
        </div>

        {/* Min Confidence */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="min-confidence" className="font-medium text-slate-700">
              Confianza mínima
            </label>
            <span className="font-mono tabular-nums font-medium text-blue-700">
              {(params.minConfidence * 100).toFixed(0)}% ({params.minConfidence.toFixed(2)})
            </span>
          </div>
          <input
            id="min-confidence"
            type="range"
            min={0.05}
            max={1.0}
            step={0.05}
            value={params.minConfidence}
            onChange={(e) =>
              onParamsChange({ ...params, minConfidence: Number(e.target.value) })
            }
            className="w-full apriori-slider"
          />
        </div>

        {/* Min Lift */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="min-lift" className="font-medium text-slate-700">
              Lift mínimo
            </label>
            <span className="font-mono tabular-nums font-medium text-blue-700">
              {params.minLift.toFixed(2)}×
            </span>
          </div>
          <input
            id="min-lift"
            type="range"
            min={0.5}
            max={4.0}
            step={0.05}
            value={params.minLift}
            onChange={(e) =>
              onParamsChange({ ...params, minLift: Number(e.target.value) })
            }
            className="w-full apriori-slider"
          />
        </div>

        {/* Max rule length */}
        <div>
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Tamaño máx. de combinación (k)
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {[2, 3, 4].map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => onParamsChange({ ...params, maxRuleLength: len })}
                className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer ${
                  params.maxRuleLength === len
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                k = {len}
              </button>
            ))}
          </div>
        </div>

        {/* Product filter */}
        <div className="pt-1 border-t border-slate-100 space-y-2">
          <label
            htmlFor="product-filter"
            className="block text-xs font-medium text-slate-700"
          >
            Filtrar regla por producto
          </label>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="product-filter"
              type="text"
              placeholder="Ej. Leche, Pan..."
              value={params.filterProduct}
              onChange={(e) =>
                onParamsChange({ ...params, filterProduct: e.target.value })
              }
              className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
            {params.filterProduct && (
              <button
                type="button"
                onClick={() => onParamsChange({ ...params, filterProduct: '' })}
                aria-label="Limpiar filtro de producto"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'both', label: 'Ambos' },
                { id: 'antecedent', label: 'Si lleva' },
                { id: 'consequent', label: 'Sugiere' },
              ] as const
            ).map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => onParamsChange({ ...params, filterRole: role.id })}
                className={`py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  params.filterRole === role.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
};
