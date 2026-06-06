import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { DocViewerConfig } from '../types/doc';
import { DEFAULT_EXCLUDE, DEFAULT_INCLUDE } from '../types/doc';

const CONFIG_FILENAME = '.docviewer.yaml';

export function resolveDocRoot(): string {
  const rootIndex = process.argv.indexOf('--root');
  if (rootIndex !== -1 && process.argv[rootIndex + 1]) {
    return path.resolve(process.cwd(), process.argv[rootIndex + 1]!);
  }

  if (process.env.DOC_ROOT) {
    return path.resolve(process.cwd(), process.env.DOC_ROOT);
  }

  return path.resolve(process.cwd(), '../discuss');
}

export function loadDocViewerConfig(docRoot: string): DocViewerConfig {
  const configPath = path.join(docRoot, CONFIG_FILENAME);
  if (!fs.existsSync(configPath)) {
    return {
      include: DEFAULT_INCLUDE,
      exclude: DEFAULT_EXCLUDE,
    };
  }

  const raw = parseYaml(fs.readFileSync(configPath, 'utf8')) as DocViewerConfig;
  return {
    include: raw.include ?? DEFAULT_INCLUDE,
    exclude: raw.exclude ?? DEFAULT_EXCLUDE,
  };
}
