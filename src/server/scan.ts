import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { glob } from 'glob';
import { loadDocViewerConfig } from '../config/resolve-root';
import type { DocFrontmatter, DocMode, DocRecord } from '../types/doc';

function inferId(relativePath: string, frontmatter: DocFrontmatter): string {
  if (frontmatter.id) return frontmatter.id;

  const basename = path.basename(relativePath, '.md');
  const prefix = relativePath.split('/')[0];
  const modePrefix =
    prefix === 'adr' ? 'ADR' : prefix === 'discussions' ? 'DISC' : prefix === 'notes' ? 'NOTE' : 'DOC';
  const numeric = basename.match(/^(\d+)/)?.[1]?.padStart(4, '0') ?? basename;
  return `${modePrefix}-${numeric}`;
}

function inferMode(relativePath: string, frontmatter: DocFrontmatter): DocMode {
  if (frontmatter.mode) return frontmatter.mode;
  if (relativePath.startsWith('adr/')) return 'adr';
  if (relativePath.startsWith('discussions/')) return 'discussion';
  if (relativePath.startsWith('notes/')) return 'note';
  return 'note';
}

function extractTitle(content: string, fallback: string): string {
  const match = content.match(/^#\s+(.+)$/m);
  if (!match) return fallback;
  return match[1]!.replace(/^ADR-\d+:\s*/i, '').replace(/^DISC-\d+:\s*/i, '').trim();
}

function normalizeList(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String);
  return [String(value)];
}

function normalizeFrontmatter(data: Record<string, unknown>, relativePath: string): DocFrontmatter {
  const fm: DocFrontmatter = {
    id: data.id ? String(data.id) : undefined,
    mode: data.mode ? (String(data.mode) as DocMode) : undefined,
    status: data.status ? String(data.status) : undefined,
    projects: normalizeList(data.projects),
    topics: normalizeList(data.topics),
    tags: normalizeList(data.tags),
    created: data.created
      ? data.created instanceof Date
        ? data.created.toISOString().slice(0, 10)
        : String(data.created)
      : undefined,
    authors: normalizeList(data.authors),
    derived_from: data.derived_from ? String(data.derived_from) : undefined,
    supersedes: data.supersedes ? String(data.supersedes) : undefined,
    superseded_by: data.superseded_by ? String(data.superseded_by) : undefined,
  };

  fm.mode = inferMode(relativePath, fm);
  fm.id = inferId(relativePath, fm);
  return fm;
}

export async function scanDocuments(docRoot: string): Promise<DocRecord[]> {
  const config = loadDocViewerConfig(docRoot);
  const patterns = config.include ?? ['**/*.md'];
  const ignore = config.exclude ?? [];

  const files = await glob(patterns, {
    cwd: docRoot,
    absolute: true,
    ignore,
    nodir: true,
  });

  const records: DocRecord[] = [];

  for (const filePath of files.sort()) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = matter(raw);
    const relativePath = path.relative(docRoot, filePath).split(path.sep).join('/');
    const frontmatter = normalizeFrontmatter(parsed.data as Record<string, unknown>, relativePath);
    const title = extractTitle(parsed.content, frontmatter.id ?? relativePath);

    records.push({
      id: frontmatter.id!,
      filePath,
      relativePath,
      title,
      frontmatter,
      body: parsed.content,
      links: [],
    });
  }

  return records;
}
