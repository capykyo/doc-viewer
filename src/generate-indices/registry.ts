import fs from 'node:fs';
import path from 'node:path';

export interface RegistryEntry {
  slug: string;
  description: string;
}

export interface Registry {
  projects: RegistryEntry[];
  topics: RegistryEntry[];
}

function parseTable(section: string): RegistryEntry[] {
  const lines = section.split('\n');
  const entries: RegistryEntry[] = [];

  for (const line of lines) {
    const match = line.match(/^\|\s*`?([^|`]+)`?\s*\|\s*(.+?)\s*\|$/);
    if (!match) continue;
    const slug = match[1]!.trim();
    const description = match[2]!.trim();
    if (slug === 'Slug' || slug.startsWith('---')) continue;
    entries.push({ slug, description });
  }

  return entries;
}

export function loadRegistry(docRoot: string): Registry {
  const readmePath = path.join(docRoot, 'indices/README.md');
  const content = fs.readFileSync(readmePath, 'utf8');

  const projectsSection = content.match(/## Projects\s+([\s\S]*?)(?=## Topics|$)/)?.[1] ?? '';
  const topicsSection = content.match(/## Topics\s+([\s\S]*?)(?=## Index Views|$)/)?.[1] ?? '';

  return {
    projects: parseTable(projectsSection),
    topics: parseTable(topicsSection),
  };
}

export function mergeSlugs(registry: RegistryEntry[], fromDocs: string[]): string[] {
  const known = new Set(registry.map((entry) => entry.slug));
  const extras = [...new Set(fromDocs.filter((slug) => !known.has(slug)))].sort();
  return [...registry.map((entry) => entry.slug), ...extras];
}

export function descriptionFor(registry: RegistryEntry[], slug: string): string | undefined {
  return registry.find((entry) => entry.slug === slug)?.description;
}
