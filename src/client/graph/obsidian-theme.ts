import type cytoscape from 'cytoscape';
import type { StylesheetStyle } from 'cytoscape';
import type { EdgeType } from '../../types/doc';

/** Obsidian-like palette: muted nodes, subtle edges on dark canvas */
export const OBSIDIAN = {
  canvas: '#1e1e1e',
  panel: 'rgba(30, 30, 30, 0.92)',
  panelBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#dcddde',
  textMuted: '#999',
  edge: 'rgba(255, 255, 255, 0.18)',
  edgeHighlight: 'rgba(255, 255, 255, 0.55)',
  edgeImplicit: 'rgba(255, 255, 255, 0.08)',
  nodeBorder: 'rgba(255, 255, 255, 0.35)',
  modes: {
    adr: '#7c6af2',
    discussion: '#3dd68c',
    note: '#8b8b8b',
  } as Record<string, string>,
};

export function nodeSize(degree: number): number {
  return Math.min(28, Math.max(8, 8 + degree * 1.8));
}

export function buildObsidianStylesheet(edgeTypes: EdgeType[]): StylesheetStyle[] {
  return [
    {
      selector: 'node',
      style: {
        label: 'data(shortLabel)',
        'text-valign': 'bottom',
        'text-halign': 'center',
        'text-margin-y': 6,
        'font-size': 9,
        'font-family': 'Inter, system-ui, sans-serif',
        color: OBSIDIAN.textMuted,
        'text-outline-width': 2,
        'text-outline-color': OBSIDIAN.canvas,
        'text-outline-opacity': 0.9,
        'background-color': '#8b8b8b',
        width: 'data(size)',
        height: 'data(size)',
        'border-width': 1,
        'border-color': 'rgba(255,255,255,0.12)',
        'border-opacity': 0.6,
        'transition-property': 'opacity, border-width, border-color, background-color',
        'transition-duration': 150,
      },
    },
    {
      selector: 'node[mode = "adr"]',
      style: { 'background-color': OBSIDIAN.modes.adr },
    },
    {
      selector: 'node[mode = "discussion"]',
      style: { 'background-color': OBSIDIAN.modes.discussion },
    },
    {
      selector: 'node[mode = "note"]',
      style: { 'background-color': OBSIDIAN.modes.note },
    },
    {
      selector: 'node.highlighted',
      style: {
        'border-width': 2,
        'border-color': OBSIDIAN.nodeBorder,
        color: OBSIDIAN.text,
        'z-index': 10,
      },
    },
    {
      selector: 'node.focused',
      style: {
        'border-width': 3,
        'border-color': '#ffffff',
        color: '#ffffff',
        'z-index': 20,
      },
    },
    {
      selector: 'node.faded',
      style: { opacity: 0.12 },
    },
    {
      selector: 'edge',
      style: {
        width: 1,
        'line-color': OBSIDIAN.edge,
        opacity: 0.35,
        'curve-style': 'straight',
      },
    },
    ...edgeTypes.map((type) => ({
      selector: `edge[type = "${type}"]`,
      style: {
        'line-style': type.startsWith('same_') ? ('dashed' as const) : ('solid' as const),
        'line-color': type.startsWith('same_') ? OBSIDIAN.edgeImplicit : OBSIDIAN.edge,
        opacity: type.startsWith('same_') ? 0.2 : 0.35,
      },
    })),
    {
      selector: 'edge.highlighted',
      style: {
        'line-color': OBSIDIAN.edgeHighlight,
        opacity: 0.85,
        width: 1.5,
      },
    },
    {
      selector: 'edge.faded',
      style: { opacity: 0.04 },
    },
  ];
}

export function truncateLabel(text: string, max = 22): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function clearFocus(cy: cytoscape.Core): void {
  cy.elements().removeClass('highlighted faded focused');
}

export function focusNeighborhood(cy: cytoscape.Core, node: cytoscape.NodeSingular): void {
  const hood = node.closedNeighborhood();
  cy.elements().addClass('faded');
  hood.removeClass('faded');
  node.addClass('focused');
  node.neighborhood('node').addClass('highlighted');
  hood.edges().addClass('highlighted');
}
