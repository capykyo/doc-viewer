import path from 'node:path';
import type { FSWatcher } from 'chokidar';
import chokidar from 'chokidar';
import { scanDocuments } from './scan';
import { renderMarkdown } from './render';
import { buildExplicitEdges, buildGraphNodes, buildImplicitEdges } from './graph/index';
import type { DocRecord, DocSummary, GraphData, GraphEdge } from '../types/doc';
import { IMPLICIT_EDGE_DEFAULTS } from '../types/doc';

export class DocStore {
  private docs: DocRecord[] = [];
  private watcher: FSWatcher | null = null;
  private reloadTimer: NodeJS.Timeout | null = null;

  constructor(private readonly docRoot: string) {}

  async start(): Promise<void> {
    await this.reload();

    this.watcher = chokidar.watch(this.docRoot, {
      ignoreInitial: true,
      ignored: (watchPath) => watchPath.includes('node_modules'),
    });

    const scheduleReload = () => {
      if (this.reloadTimer) clearTimeout(this.reloadTimer);
      this.reloadTimer = setTimeout(() => {
        void this.reload();
      }, 200);
    };

    this.watcher.on('add', scheduleReload);
    this.watcher.on('change', scheduleReload);
    this.watcher.on('unlink', scheduleReload);
  }

  async reload(): Promise<void> {
    const scanned = await scanDocuments(this.docRoot);

    this.docs = await Promise.all(
      scanned.map(async (doc) => {
        const rendered = await renderMarkdown(doc.body);
        return { ...doc, links: rendered.links };
      }),
    );
  }

  getDocRoot(): string {
    return this.docRoot;
  }

  listDocs(): DocSummary[] {
    const summaries = this.docs.map((doc) => ({
      id: doc.id,
      title: doc.title,
      mode: doc.frontmatter.mode ?? 'note',
      status: doc.frontmatter.status ?? 'unknown',
      projects: doc.frontmatter.projects ?? [],
      topics: doc.frontmatter.topics ?? [],
      tags: doc.frontmatter.tags ?? [],
      created: doc.frontmatter.created,
      relativePath: doc.relativePath,
    }));

    return summaries.sort((a, b) => {
      const dateA = a.created ?? '';
      const dateB = b.created ?? '';
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return a.id.localeCompare(b.id);
    });
  }

  getDoc(id: string): DocRecord | undefined {
    return this.docs.find((doc) => doc.id === id);
  }

  async getDocHtml(id: string): Promise<{ doc: DocRecord; html: string } | null> {
    const doc = this.getDoc(id);
    if (!doc) return null;
    const { html } = await renderMarkdown(doc.body);
    return { doc, html };
  }

  getGraph(searchParams: URLSearchParams): GraphData {
    const nodes = buildGraphNodes(this.docs);
    let edges: GraphEdge[] = [
      ...buildExplicitEdges(this.docs),
      ...buildImplicitEdges(this.docs),
    ];

    const edgeTypes = searchParams.get('edgeTypes');
    if (edgeTypes) {
      const allowed = new Set(edgeTypes.split(','));
      edges = edges.filter((edge) => allowed.has(edge.type));
    } else {
      edges = edges.filter((edge) => {
        if (!edge.implicit) return true;
        return IMPLICIT_EDGE_DEFAULTS[edge.type];
      });
    }

    const mode = searchParams.get('mode');
    const project = searchParams.get('project');
    const topic = searchParams.get('topic');

    let filteredNodes = nodes;
    if (mode) filteredNodes = filteredNodes.filter((node) => node.mode === mode);
    if (project) filteredNodes = filteredNodes.filter((node) => node.projects.includes(project));
    if (topic) filteredNodes = filteredNodes.filter((node) => node.topics.includes(topic));

    const nodeIds = new Set(filteredNodes.map((node) => node.id));
    const filteredEdges = edges.filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target));

    return { nodes: filteredNodes, edges: filteredEdges };
  }
}

let store: DocStore | null = null;

export async function getDocStore(docRoot: string): Promise<DocStore> {
  if (!store || store.getDocRoot() !== path.resolve(docRoot)) {
    store = new DocStore(path.resolve(docRoot));
    await store.start();
  }
  return store;
}
