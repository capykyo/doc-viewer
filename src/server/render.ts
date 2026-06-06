import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { unified } from 'unified';

export interface RenderResult {
  html: string;
  links: string[];
}

function collectLinks(markdown: string): string[] {
  const links: string[] = [];
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);

  const visitNode = (node: { type?: string; url?: string; children?: unknown[] }) => {
    if (node.type === 'link' && node.url && (node.url.endsWith('.md') || node.url.includes('.md#'))) {
      links.push(node.url);
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) visitNode(child as { type?: string; url?: string; children?: unknown[] });
    }
  };

  visitNode(tree as { type?: string; url?: string; children?: unknown[] });
  return links;
}

export async function renderMarkdown(markdown: string): Promise<RenderResult> {
  const links = collectLinks(markdown);

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown);

  return {
    html: String(file),
    links,
  };
}
