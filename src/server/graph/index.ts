import path from 'node:path';
import type { DocRecord, GraphEdge, GraphNode } from '../../types/doc';

function addEdge(edges: GraphEdge[], source: string, target: string, type: GraphEdge['type'], implicit: boolean) {
  if (source === target) return;
  const id = `${source}->${target}:${type}`;
  if (edges.some((edge) => edge.id === id)) return;
  edges.push({ id, source, target, type, implicit });
}

function resolveLinkTarget(link: string, source: DocRecord, byRelative: Map<string, DocRecord>, byId: Map<string, DocRecord>): string | null {
  if (link.startsWith('http://') || link.startsWith('https://')) return null;

  const [pathname] = link.split('#');
  if (!pathname) return null;

  const normalized = pathname.replace(/^\.\//, '');
  const absoluteFromSource = path.posix.normalize(path.posix.join(path.posix.dirname(source.relativePath), normalized));

  const byRelativeHit = byRelative.get(absoluteFromSource) ?? byRelative.get(normalized);
  if (byRelativeHit) return byRelativeHit.id;

  const idMatch = normalized.match(/(?:ADR|DISC|NOTE)-\d+/i);
  if (idMatch) {
    const id = idMatch[0]!.toUpperCase().replace(/(ADR|DISC|NOTE)-(\d+)/, (_, p, n) => `${p}-${n.padStart(4, '0')}`);
    return byId.get(id)?.id ?? null;
  }

  return null;
}

export function buildExplicitEdges(docs: DocRecord[]): GraphEdge[] {
  const edges: GraphEdge[] = [];
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const byRelative = new Map(docs.map((doc) => [doc.relativePath, doc]));

  for (const doc of docs) {
    const fm = doc.frontmatter;
    if (fm.derived_from && byId.has(fm.derived_from)) {
      addEdge(edges, doc.id, fm.derived_from, 'derived_from', false);
    }
    if (fm.supersedes && byId.has(fm.supersedes)) {
      addEdge(edges, doc.id, fm.supersedes, 'supersedes', false);
    }
    if (fm.superseded_by && byId.has(fm.superseded_by)) {
      addEdge(edges, doc.id, fm.superseded_by, 'superseded_by', false);
    }

    for (const link of doc.links) {
      const target = resolveLinkTarget(link, doc, byRelative, byId);
      if (target) addEdge(edges, doc.id, target, 'markdown_link', false);
    }
  }

  return edges;
}

export function buildImplicitEdges(docs: DocRecord[]): GraphEdge[] {
  const edges: GraphEdge[] = [];

  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      const a = docs[i]!;
      const b = docs[j]!;

      const sharedProjects = a.frontmatter.projects?.filter((p) => b.frontmatter.projects?.includes(p)) ?? [];
      if (sharedProjects.length > 0) addEdge(edges, a.id, b.id, 'same_project', true);

      const sharedTopics = a.frontmatter.topics?.filter((t) => b.frontmatter.topics?.includes(t)) ?? [];
      if (sharedTopics.length > 0) addEdge(edges, a.id, b.id, 'same_topic', true);

      const sharedTags = a.frontmatter.tags?.filter((t) => b.frontmatter.tags?.includes(t)) ?? [];
      if (sharedTags.length > 0) addEdge(edges, a.id, b.id, 'same_tag', true);
    }
  }

  return edges;
}

export function buildGraphNodes(docs: DocRecord[]): GraphNode[] {
  return docs.map((doc) => ({
    id: doc.id,
    label: doc.title,
    mode: doc.frontmatter.mode ?? 'note',
    status: doc.frontmatter.status ?? 'unknown',
    projects: doc.frontmatter.projects ?? [],
    topics: doc.frontmatter.topics ?? [],
  }));
}
