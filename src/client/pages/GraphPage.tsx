import cytoscape from 'cytoscape';
import fcose from 'cytoscape-fcose';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { EdgeType, GraphData } from '../../types/doc';
import { IMPLICIT_EDGE_DEFAULTS } from '../../types/doc';
import {
  OBSIDIAN,
  buildObsidianStylesheet,
  clearFocus,
  focusNeighborhood,
  nodeSize,
  truncateLabel,
} from '../graph/obsidian-theme';

cytoscape.use(fcose);

const ALL_EDGE_TYPES = Object.keys(IMPLICIT_EDGE_DEFAULTS) as EdgeType[];
const SIDEBAR_W = 280;

function computeDegrees(graph: GraphData): Map<string, number> {
  const degrees = new Map<string, number>();
  for (const node of graph.nodes) degrees.set(node.id, 0);
  for (const edge of graph.edges) {
    degrees.set(edge.source, (degrees.get(edge.source) ?? 0) + 1);
    degrees.set(edge.target, (degrees.get(edge.target) ?? 0) + 1);
  }
  return degrees;
}

export function GraphPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const focusedIdRef = useRef<string | null>(null);
  const navigate = useNavigate();

  const [graph, setGraph] = useState<GraphData | null>(null);
  const [mode, setMode] = useState('');
  const [project, setProject] = useState('');
  const [topic, setTopic] = useState('');
  const [showLabels, setShowLabels] = useState(true);
  const [showPanel, setShowPanel] = useState(true);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [enabledEdges, setEnabledEdges] = useState<Record<EdgeType, boolean>>({ ...IMPLICIT_EDGE_DEFAULTS });

  const activeEdgeTypes = useMemo(
    () => ALL_EDGE_TYPES.filter((type) => enabledEdges[type]),
    [enabledEdges],
  );

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (mode) params.set('mode', mode);
    if (project) params.set('project', project);
    if (topic) params.set('topic', topic);
    params.set('edgeTypes', activeEdgeTypes.join(','));
    return params.toString();
  }, [mode, project, topic, activeEdgeTypes]);

  useEffect(() => {
    fetch(`/api/graph?${query}`)
      .then((res) => res.json())
      .then((data: GraphData) => setGraph(data));
  }, [query]);

  useEffect(() => {
    if (!containerRef.current || !graph) return;

    cyRef.current?.destroy();
    const degrees = computeDegrees(graph);

    const cy = cytoscape({
      container: containerRef.current,
      minZoom: 0.15,
      maxZoom: 3,
      wheelSensitivity: 0.25,
      elements: [
        ...graph.nodes.map((node) => ({
          data: {
            id: node.id,
            label: node.label,
            shortLabel: truncateLabel(node.label),
            mode: node.mode,
            size: nodeSize(degrees.get(node.id) ?? 0),
          },
        })),
        ...graph.edges.map((edge) => ({
          data: {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            type: edge.type,
            implicit: edge.implicit,
          },
        })),
      ],
      style: buildObsidianStylesheet(activeEdgeTypes),
      layout: {
        name: 'fcose',
        animate: true,
        animationDuration: 800,
        randomize: true,
        fit: true,
        padding: 48,
        nodeDimensionsIncludeLabels: true,
        quality: 'default',
        nodeRepulsion: 6500,
        idealEdgeLength: 120,
        edgeElasticity: 0.45,
        nestingFactor: 0.1,
        gravity: 0.25,
        numIter: 2500,
        tile: true,
      } as cytoscape.LayoutOptions,
    });

    cy.on('mouseover', 'node', (event) => {
      focusNeighborhood(cy, event.target);
    });

    cy.on('mouseout', 'node', () => {
      const pinned = focusedIdRef.current;
      if (pinned) {
        const node = cy.getElementById(pinned);
        if (node.nonempty()) focusNeighborhood(cy, node);
        else clearFocus(cy);
      } else {
        clearFocus(cy);
      }
    });

    cy.on('tap', 'node', (event) => {
      const id = event.target.data('id') as string;
      focusedIdRef.current = id;
      setFocusedId(id);
      focusNeighborhood(cy, event.target);
      cy.animate({
        center: { eles: event.target },
        zoom: Math.min(1.6, cy.maxZoom()),
        duration: 280,
      });
    });

    cy.on('dbltap', 'node', (event) => {
      const id = event.target.data('id') as string;
      navigate(`/doc/${encodeURIComponent(id)}`);
    });

    cy.on('tap', (event) => {
      if (event.target === cy) {
        focusedIdRef.current = null;
        setFocusedId(null);
        clearFocus(cy);
      }
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [graph, navigate, activeEdgeTypes]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.style()
      .selector('node')
      .style('label', showLabels ? 'data(shortLabel)' : '');
    cy.style().update();
  }, [showLabels]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    requestAnimationFrame(() => {
      cy.resize();
      cy.fit(undefined, 48);
    });
  }, [showPanel]);

  const projects = useMemo(
    () => [...new Set(graph?.nodes.flatMap((node) => node.projects) ?? [])].sort(),
    [graph],
  );
  const topics = useMemo(
    () => [...new Set(graph?.nodes.flatMap((node) => node.topics) ?? [])].sort(),
    [graph],
  );

  const zoom = (factor: number) => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({ level: cy.zoom() * factor, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  };

  return (
    <div className="flex h-full w-full">
      {/* canvas */}
      <div className="relative min-w-0 flex-1">
        <div ref={containerRef} className="absolute inset-0" style={{ background: OBSIDIAN.canvas }} />

        <div className="pointer-events-none absolute bottom-4 left-4 text-xs" style={{ color: OBSIDIAN.textMuted }}>
          {graph ? `${graph.nodes.length} 节点 · ${graph.edges.length} 连线` : '加载中…'}
        </div>

        <div className="absolute bottom-4 right-4 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => zoom(1.25)}
            className="flex h-8 w-8 items-center justify-center rounded text-lg hover:bg-white/10"
            style={{ background: OBSIDIAN.panel, color: OBSIDIAN.text, border: `1px solid ${OBSIDIAN.panelBorder}` }}
            title="放大"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => zoom(0.8)}
            className="flex h-8 w-8 items-center justify-center rounded text-lg hover:bg-white/10"
            style={{ background: OBSIDIAN.panel, color: OBSIDIAN.text, border: `1px solid ${OBSIDIAN.panelBorder}` }}
            title="缩小"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => cyRef.current?.fit(undefined, 48)}
            className="flex h-8 w-8 items-center justify-center rounded text-xs hover:bg-white/10"
            style={{ background: OBSIDIAN.panel, color: OBSIDIAN.text, border: `1px solid ${OBSIDIAN.panelBorder}` }}
            title="适应屏幕"
          >
            ⊡
          </button>
        </div>

        {!showPanel && (
          <button
            type="button"
            onClick={() => setShowPanel(true)}
            className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-l px-1.5 py-3 text-xs hover:bg-white/10"
            style={{
              background: OBSIDIAN.panel,
              color: OBSIDIAN.textMuted,
              border: `1px solid ${OBSIDIAN.panelBorder}`,
              borderRight: 'none',
            }}
            title="显示面板"
          >
            ‹
          </button>
        )}
      </div>

      {/* sidebar — fixed width, no overlap */}
      {showPanel && (
        <aside
          className="flex shrink-0 flex-col overflow-y-auto border-l text-xs"
          style={{
            width: SIDEBAR_W,
            background: '#252525',
            borderColor: OBSIDIAN.panelBorder,
            color: OBSIDIAN.text,
          }}
        >
          <div
            className="flex shrink-0 items-center justify-between border-b px-3 py-2"
            style={{ borderColor: OBSIDIAN.panelBorder }}
          >
            <span className="font-medium" style={{ color: OBSIDIAN.textMuted }}>
              图谱设置
            </span>
            <button
              type="button"
              onClick={() => setShowPanel(false)}
              className="rounded px-2 py-0.5 hover:bg-white/10"
              style={{ color: OBSIDIAN.textMuted }}
              title="隐藏面板"
            >
              ›
            </button>
          </div>

          <div className="space-y-4 p-3">
            <section>
              <p className="mb-2 font-medium" style={{ color: OBSIDIAN.textMuted }}>
                筛选
              </p>
              <div className="space-y-2">
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full rounded px-2 py-1.5"
                  style={{ background: '#2a2a2a', color: OBSIDIAN.text, border: `1px solid ${OBSIDIAN.panelBorder}` }}
                >
                  <option value="">全部 mode</option>
                  <option value="adr">adr</option>
                  <option value="discussion">discussion</option>
                  <option value="note">note</option>
                </select>
                <select
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  className="w-full rounded px-2 py-1.5"
                  style={{ background: '#2a2a2a', color: OBSIDIAN.text, border: `1px solid ${OBSIDIAN.panelBorder}` }}
                >
                  <option value="">全部 project</option>
                  {projects.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded px-2 py-1.5"
                  style={{ background: '#2a2a2a', color: OBSIDIAN.text, border: `1px solid ${OBSIDIAN.panelBorder}` }}
                >
                  <option value="">全部 topic</option>
                  {topics.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section>
              <p className="mb-2 font-medium" style={{ color: OBSIDIAN.textMuted }}>
                显示
              </p>
              <label className="flex items-center gap-2 py-0.5">
                <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
                节点标签
              </label>
            </section>

            <section>
              <p className="mb-2 font-medium" style={{ color: OBSIDIAN.textMuted }}>
                连线类型
              </p>
              <div className="space-y-1">
                {ALL_EDGE_TYPES.map((type) => (
                  <label key={type} className="flex items-center gap-2 py-0.5">
                    <input
                      type="checkbox"
                      checked={enabledEdges[type]}
                      onChange={(e) => setEnabledEdges((prev) => ({ ...prev, [type]: e.target.checked }))}
                    />
                    <span style={{ color: type.startsWith('same_') ? OBSIDIAN.textMuted : OBSIDIAN.text }}>{type}</span>
                  </label>
                ))}
              </div>
            </section>

            <section>
              <p className="mb-2 font-medium" style={{ color: OBSIDIAN.textMuted }}>
                图例
              </p>
              <div className="space-y-1">
                {Object.entries(OBSIDIAN.modes).map(([key, color]) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                    <span style={{ color: OBSIDIAN.textMuted }}>{key}</span>
                  </div>
                ))}
              </div>
            </section>

            <p style={{ color: OBSIDIAN.textMuted, lineHeight: 1.5 }}>
              单击聚焦 · 双击打开文档
              <br />
              滚轮缩放 · 拖拽平移
            </p>

            {focusedId && (
              <button
                type="button"
                onClick={() => navigate(`/doc/${encodeURIComponent(focusedId)}`)}
                className="w-full rounded py-1.5 text-center hover:brightness-110"
                style={{ background: OBSIDIAN.modes.adr, color: '#fff' }}
              >
                打开 {focusedId}
              </button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
