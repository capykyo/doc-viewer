import fs from 'node:fs';
import path from 'node:path';
import type { DocRecord } from '../types/doc';
import { renderAdrReadme, toDocEntry } from './format';

export async function generateIndices(docRoot: string, docs: DocRecord[]): Promise<string[]> {
  const entries = docs.map(toDocEntry);
  const filePath = path.join(docRoot, 'adr/README.md');
  const content = renderAdrReadme(entries);

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');

  return [path.relative(docRoot, filePath)];
}
