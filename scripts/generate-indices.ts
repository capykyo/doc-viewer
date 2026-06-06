import { resolveDocRoot } from '../src/config/resolve-root';
import { generateIndices } from '../src/generate-indices/index';
import { scanDocuments } from '../src/server/scan';

async function main(): Promise<void> {
  const docRoot = resolveDocRoot();
  const docs = await scanDocuments(docRoot);
  const written = await generateIndices(docRoot, docs);

  console.log(`Generated ${written.length} files in ${docRoot}:`);
  for (const file of written) {
    console.log(`  - ${file}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
