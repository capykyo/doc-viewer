import fs from 'node:fs';
import path from 'node:path';
import type { DocRecord } from '../types/doc';
import {
  renderAdrReadme,
  renderByMode,
  renderByProject,
  renderByTopic,
  toDocEntry,
} from './format';
import { descriptionFor, loadRegistry, mergeSlugs } from './registry';

export async function generateIndices(docRoot: string, docs: DocRecord[]): Promise<string[]> {
  const registry = loadRegistry(docRoot);
  const entries = docs.map(toDocEntry);

  const projectSlugs = mergeSlugs(
    registry.projects,
    entries.flatMap((doc) => doc.projects),
  );
  const topicSlugs = mergeSlugs(
    registry.topics,
    entries.flatMap((doc) => doc.topics),
  );

  const projectDescriptions = new Map<string, string>();
  for (const slug of projectSlugs) {
    const description = descriptionFor(registry.projects, slug);
    if (description) projectDescriptions.set(slug, description);
  }

  const topicDescriptions = new Map<string, string>();
  for (const slug of topicSlugs) {
    const description = descriptionFor(registry.topics, slug);
    if (description) topicDescriptions.set(slug, description);
  }

  const outputs: Array<[string, string]> = [
    [path.join(docRoot, 'indices/by-mode.md'), renderByMode(entries)],
    [path.join(docRoot, 'indices/by-project.md'), renderByProject(entries, projectSlugs, projectDescriptions)],
    [path.join(docRoot, 'indices/by-topic.md'), renderByTopic(entries, topicSlugs, topicDescriptions)],
    [path.join(docRoot, 'adr/README.md'), renderAdrReadme(entries)],
  ];

  const written: string[] = [];
  for (const [filePath, content] of outputs) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
    written.push(path.relative(docRoot, filePath));
  }

  return written;
}
