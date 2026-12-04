import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { AssociationRule, ItemStat } from '../types/apriori';

interface NetworkGraphProps {
  rules: AssociationRule[];
  itemStats: ItemStat[];
  compact?: boolean;
  onExpand?: () => void;
  onSelectProductFilter?: (product: string) => void;
}

interface GraphNode {
  id: string;
  support: number;
  count: number;
  degree: number;
  x: number;
  y: number;
  radius: number;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  support: number;
  confidence: number;
  lift: number;
  ruleLabel: string;
}

const VIEW_W = 920;
const VIEW_H = 540;

function computeInitialPositions(
  nodeIds: string[],
  edges: GraphEdge[],
  layoutMode: 'force' | 'circular'
): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {};
  const n = nodeIds.length;
  if (n === 0) return pos;

  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2;
  const ringR = Math.min(VIEW_W, VIEW_H) * 0.36;

  nodeIds.forEach((id, idx) => {
    const angle = (2 * Math.PI * idx) / n - Math.PI / 2;
    pos[id] = {
      x: cx + ringR * Math.cos(angle),
      y: cy + ringR * Math.sin(angle),
    };
  });

  if (layoutMode === 'circular' || n <= 2) {
    return pos;
  }

  // Deterministic force-directed relaxation (140 iterations)
  const vel: Record<string, { vx: number; vy: number }> = {};
  nodeIds.forEach((id) => {
    vel[id] = { vx: 0, vy: 0 };
  });

  const repulsionK = 6800;
  const springLen = n <= 6 ? 190 : n <= 12 ? 155 : 130;

  for (let iter = 0; iter < 150; iter++) {
    const cooling = 1 - iter / 160;

    // Repulsion between all node pairs
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const u = nodeIds[i];
        const v = nodeIds[j];
        let dx = pos[u].x - pos[v].x;
        let dy = pos[u].y - pos[v].y;
        const distSq = dx * dx + dy * dy + 0.01;
        const dist = Math.sqrt(distSq);
        const force = (repulsionK / distSq) * cooling;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        vel[u].vx += fx;
        vel[u].vy += fy;
        vel[v].vx -= fx;
        vel[v].vy -= fy;
      }
    }

    // Spring attraction along edges
    for (const e of edges) {
      const a = pos[e.source];
      const b = pos[e.target];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const targetDist = springLen / Math.max(0.8, Math.min(1.6, e.lift * 0.7));
      const force = (dist - targetDist) * 0.045 * cooling;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      vel[e.source].vx += fx;
      vel[e.source].vy += fy;
      vel[e.target].vx -= fx;
      vel[e.target].vy -= fy;
    }

    // Center gravity & integration
    for (const id of nodeIds) {
      vel[id].vx += (cx - pos[id].x) * 0.012;
      vel[id].vy += (cy - pos[id].y) * 0.012;

      vel[id].vx *= 0.82;
      vel[id].vy *= 0.82;

      pos[id].x = Math.max(68, Math.min(VIEW_W - 68, pos[id].x + vel[id].vx));
      pos[id].y = Math.max(58, Math.min(VIEW_H - 58, pos[id].y + vel[id].vy));
    }
  }

  return pos;
}

export const NetworkGraph: React.FC<NetworkGraphProps> = ({
  rules,
  itemStats,
  compact = false,
  onExpand,
  onSelectProductFilter,
}) => {
  const [maxEdges, setMaxEdges] = useState<number>(compact ? 14 : 28);
  const [layoutMode, setLayoutMode] = useState<'force' | 'circular'>('force');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [nodePositions, setNodePositions] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Build pairwise directed graph edges from top rules
  const { nodes, edges } = useMemo(() => {
    const statMap = new Map(itemStats.map((s) => [s.name, s]));
    const edgeMap = new Map<string, GraphEdge>();

    // Sort rules by lift * confidence to keep strongest connections
    const sorted = [...rules].sort(
      (a, b) => b.lift * b.confidence - a.lift * a.confidence
    );

    for (const rule of sorted) {
      if (edgeMap.size >= maxEdges) break;
      // Represent each antecedent -> consequent pair cleanly in the product network
      for (const ant of rule.antecedent) {
        for (const cons of rule.consequent) {
          if (ant === cons) continue;
          const eid = `${ant}__TO__${cons}`;
          const existing = edgeMap.get(eid);
          if (!existing || rule.lift > existing.lift) {
            edgeMap.set(eid, {
              id: eid,
              source: ant,
              target: cons,
              support: rule.support,
              confidence: rule.confidence,
              lift: rule.lift,
              ruleLabel: `${rule.antecedent.join(' + ')} → ${rule.consequent.join(' + ')}`,
            });
          }
          if (edgeMap.size >= maxEdges) break;
        }
        if (edgeMap.size >= maxEdges) break;
      }
    }

    const edgeList = Array.from(edgeMap.values());
    const nodeDegree = new Map<string, number>();
    for (const e of edgeList) {
      nodeDegree.set(e.source, (nodeDegree.get(e.source) ?? 0) + 1);
      nodeDegree.set(e.target, (nodeDegree.get(e.target) ?? 0) + 1);
    }

    const activeNodeIds = Array.from(nodeDegree.keys());
    const maxSup = Math.max(
      0.01,
      ...activeNodeIds.map((id) => statMap.get(id)?.support ?? 0.1)
    );

    const nodeList: GraphNode[] = activeNodeIds.map((id) => {
      const stat = statMap.get(id);
      const sup = stat?.support ?? 0.1;
      const radius = 15 + (sup / maxSup) * 14;
      return {
        id,
        support: sup,
        count: stat?.count ?? 0,
        degree: nodeDegree.get(id) ?? 1,
        x: VIEW_W / 2,
        y: VIEW_H / 2,
        radius,
      };
    });

    return { nodes: nodeList, edges: edgeList };
  }, [rules, itemStats, maxEdges]);

  // Recompute positions whenever node IDs or layoutMode change
  const nodeKeySignature = nodes.map((n) => n.id).sort().join('|');
  useEffect(() => {
    const ids = nodes.map((n) => n.id);
    setNodePositions(computeInitialPositions(ids, edges, layoutMode));
    if (selectedNode && !ids.includes(selectedNode)) {
      setSelectedNode(null);
    }
  }, [nodeKeySignature, layoutMode]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = VIEW_W / rect.width;
    const scaleY = VIEW_H / rect.height;
    const rawX = (e.clientX - rect.left) * scaleX;
    const rawY = (e.clientY - rect.top) * scaleY;

    // Account for center zoom transform
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const worldX = cx + (rawX - cx) / zoom;
    const worldY = cy + (rawY - cy) / zoom;

    setNodePositions((prev) => ({
      ...prev,
      [draggingId]: {
        x: Math.max(48, Math.min(VIEW_W - 48, worldX)),
        y: Math.max(42, Math.min(VIEW_H - 42, worldY)),
      },
    }));
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'grafo_asociacion_apriori.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeNode = selectedNode ?? hoveredNodeId;
  const connectedNodeSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeNode) return set;
    set.add(activeNode);
    for (const e of edges) {
      if (e.source === activeNode) set.add(e.target);
      if (e.target === activeNode) set.add(e.source);
    }
    return set;
  }, [activeNode, edges]);

  const inspectedEdge = edges.find((e) => e.id === hoveredEdgeId) ?? null;
  const inspectedNode = nodes.find((n) => n.id === (selectedNode ?? hoveredNodeId)) ?? null;

  const selectedNodeEdges = useMemo(() => {
    if (!selectedNode) return { outgoing: [], incoming: [] };
    return {
      outgoing: edges.filter((e) => e.source === selectedNode),
      incoming: edges.filter((e) => e.target === selectedNode),
    };
  }, [selectedNode, edges]);

  if (nodes.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-medium text-slate-800">
          No hay suficientes reglas activas para trazar el grafo de nodos
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Reduce el Soporte o Confianza mínimos en los acotamientos para visualizar las conexiones entre productos.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Graph Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setLayoutMode('force')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                layoutMode === 'force'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fuerza Dirigida
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('circular')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                layoutMode === 'circular'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Circular
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <label htmlFor="edge-limit" className="whitespace-nowrap">
              Aristas:
            </label>
            <input
              id="edge-limit"
              type="range"
              min={5}
              max={Math.max(10, Math.min(60, rules.length * 2))}
              value={maxEdges}
              onChange={(e) => setMaxEdges(Number(e.target.value))}
              className="w-24 apriori-slider"
            />
            <span className="font-mono tabular-nums text-slate-800 w-6">
              {edges.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
            title="Alejar"
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums text-slate-600 w-11 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.85, Number((z + 0.15).toFixed(2))))}
            title="Acercar"
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setSelectedNode(null);
              setNodePositions(
                computeInitialPositions(
                  nodes.map((n) => n.id),
                  edges,
                  layoutMode
                )
              );
            }}
            title="Restablecer vista"
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            title="Descargar SVG"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">SVG</span>
          </button>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer"
            >
              {compact ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ampliar</span>
                </>
              ) : (
                <>
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Contraer</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative bg-slate-50/50 select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={`w-full ${compact ? 'h-[360px]' : 'h-[520px]'} touch-none`}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingId(null)}
          onPointerLeave={() => setDraggingId(null)}
          onClick={(e) => {
            if (e.target === svgRef.current) setSelectedNode(null);
          }}
        >
          <defs>
            <marker
              id="arrow-strong"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#15803d" />
            </marker>
            <marker
              id="arrow-medium"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1d4ed8" />
            </marker>
            <marker
              id="arrow-base"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#64748b" />
            </marker>
          </defs>

          <g
            transform={`translate(${VIEW_W / 2}, ${VIEW_H / 2}) scale(${zoom}) translate(${-VIEW_W / 2}, ${-VIEW_H / 2})`}
          >
            {/* Directed curved edges */}
            {edges.map((edge) => {
              const p1 = nodePositions[edge.source];
              const p2 = nodePositions[edge.target];
              if (!p1 || !p2) return null;

              const targetNode = nodes.find((n) => n.id === edge.target);
              const sourceNode = nodes.find((n) => n.id === edge.source);
              const r1 = sourceNode?.radius ?? 18;
              const r2 = (targetNode?.radius ?? 18) + 6;

              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const dist = Math.sqrt(dx * dx + dy * dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;

              // Curve offset perpendicular to line so reciprocal edges (A->B and B->A) never overlap
              const perpX = -uy * 22;
              const perpY = ux * 22;
              const startX = p1.x + ux * r1;
              const startY = p1.y + uy * r1;
              const endX = p2.x - ux * r2;
              const endY = p2.y - uy * r2;
              const ctrlX = (startX + endX) / 2 + perpX;
              const ctrlY = (startY + endY) / 2 + perpY;

              const isRelatedToActive =
                !activeNode ||
                edge.source === activeNode ||
                edge.target === activeNode;
              const isHovered = hoveredEdgeId === edge.id;

              const strokeColor =
                edge.lift >= 1.4
                  ? '#15803d'
                  : edge.lift >= 1.1
                    ? '#1d4ed8'
                    : '#64748b';
              const markerEnd =
                edge.lift >= 1.4
                  ? 'url(#arrow-strong)'
                  : edge.lift >= 1.1
                    ? 'url(#arrow-medium)'
                    : 'url(#arrow-base)';

              const strokeWidth = isHovered
                ? 3.4
                : Math.max(1.3, Math.min(3.2, edge.confidence * 3));

              return (
                <g key={edge.id}>
                  <path
                    d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeOpacity={isRelatedToActive ? (isHovered ? 1 : 0.72) : 0.12}
                    markerEnd={markerEnd}
                    className="transition-opacity duration-150 cursor-pointer"
                    onMouseEnter={() => setHoveredEdgeId(edge.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                  />
                  {/* Invisible wider hit target for easy hover */}
                  <path
                    d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={12}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredEdgeId(edge.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                  />
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const p = nodePositions[node.id];
              if (!p) return null;

              const isSelected = selectedNode === node.id;
              const isHovered = hoveredNodeId === node.id;
              const isDimmed =
                activeNode !== null && !connectedNodeSet.has(node.id);

              return (
                <g
                  key={node.id}
                  transform={`translate(${p.x}, ${p.y})`}
                  style={{ opacity: isDimmed ? 0.22 : 1 }}
                  className="cursor-grab active:cursor-grabbing transition-opacity duration-150"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDraggingId(node.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNode((prev) => (prev === node.id ? null : node.id));
                  }}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                >
                  <circle
                    r={node.radius}
                    fill={isSelected ? '#1d4ed8' : '#ffffff'}
                    stroke={isSelected || isHovered ? '#1e40af' : '#334155'}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                  />
                  <text
                    textAnchor="middle"
                    dy="0.35em"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    fill={isSelected ? '#ffffff' : '#0f172a'}
                    pointerEvents="none"
                  >
                    {Math.round(node.support * 100)}%
                  </text>
                  <text
                    textAnchor="middle"
                    y={node.radius + 14}
                    fontSize={11.5}
                    fontFamily="DM Sans, sans-serif"
                    fontWeight={isSelected ? 700 : 600}
                    fill="#0f172a"
                    pointerEvents="none"
                  >
                    {node.id.length > 20 ? `${node.id.slice(0, 18)}…` : node.id}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom Legend & Live Inspector Bar */}
        <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-600">
            <span>
              Tamaño del nodo = Soporte individual
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-700 inline-block" />
              Lift alto (&ge; 1.40×)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-700 inline-block" />
              Lift medio (1.10–1.39×)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-slate-500 inline-block" />
              Lift base (&lt; 1.10×)
            </span>
          </div>

          <div className="font-mono tabular-nums text-slate-800">
            {inspectedEdge ? (
              <span>
                {inspectedEdge.ruleLabel} | Sop {(inspectedEdge.support * 100).toFixed(1)}% · Conf{' '}
                {(inspectedEdge.confidence * 100).toFixed(1)}% · Lift{' '}
                {inspectedEdge.lift.toFixed(2)}×
              </span>
            ) : inspectedNode ? (
              <span>
                {inspectedNode.id}: {inspectedNode.count} apariciones (Soporte{' '}
                {(inspectedNode.support * 100).toFixed(1)}%, {inspectedNode.degree} conexiones)
              </span>
            ) : (
              <span className="font-sans text-slate-500">
                Haz clic en un nodo para aislar sus relaciones o arrastra para reorganizar
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Selected Node Detail Strip */}
      {selectedNode && (
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">
              Conexiones directas de {selectedNode}
            </p>
            <p className="text-slate-600">
              Sugiere ({selectedNodeEdges.outgoing.length}):{' '}
              {selectedNodeEdges.outgoing.length > 0
                ? selectedNodeEdges.outgoing
                    .map(
                      (e) =>
                        `${e.target} (${(e.confidence * 100).toFixed(0)}%, ${e.lift.toFixed(2)}×)`
                    )
                    .join(' · ')
                : 'Ninguno'}
            </p>
            <p className="text-slate-600">
              Impulsado por ({selectedNodeEdges.incoming.length}):{' '}
              {selectedNodeEdges.incoming.length > 0
                ? selectedNodeEdges.incoming
                    .map(
                      (e) =>
                        `${e.source} (${(e.confidence * 100).toFixed(0)}%, ${e.lift.toFixed(2)}×)`
                    )
                    .join(' · ')
                : 'Ninguno'}
            </p>
          </div>
          {onSelectProductFilter && (
            <button
              type="button"
              onClick={() => onSelectProductFilter(selectedNode)}
              className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-slate-300 hover:border-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Filtrar reglas de {selectedNode}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
