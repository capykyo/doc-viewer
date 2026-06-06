export type DocMode = 'adr' | 'discussion' | 'note';

export type EdgeType =
  | 'derived_from'
  | 'supersedes'
  | 'superseded_by'
  | 'markdown_link'
  | 'same_project'
  | 'same_topic'
  | 'same_tag';

export interface DocFrontmatter {
  id?: string;
  mode?: DocMode;
  status?: string;
  projects?: string[];
  topics?: string[];
  tags?: string[];
  created?: string;
  authors?: string[];
  derived_from?: string;
  supersedes?: string;
  superseded_by?: string;
}

export interface DocRecord {
  id: string;
  filePath: string;
  relativePath: string;
  title: string;
  frontmatter: DocFrontmatter;
  body: string;
  links: string[];
}

export interface DocSummary {
  id: string;
  title: string;
  mode: DocMode;
  status: string;
  projects: string[];
  topics: string[];
  tags: string[];
  created?: string;
  relativePath: string;
}

export interface GraphNode {
  id: string;
  label: string;
  mode: DocMode;
  status: string;
  projects: string[];
  topics: string[];
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: EdgeType;
  implicit: boolean;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface DocViewerConfig {
  include?: string[];
  exclude?: string[];
}

export const DEFAULT_INCLUDE = ['**/*.md'];
export const DEFAULT_EXCLUDE = ['**/README.md'];

export const IMPLICIT_EDGE_DEFAULTS: Record<EdgeType, boolean> = {
  derived_from: true,
  supersedes: true,
  superseded_by: true,
  markdown_link: true,
  same_project: true,
  same_topic: true,
  same_tag: false,
};
