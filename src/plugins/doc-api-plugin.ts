import type { Plugin } from 'vite';
import { getDocStore } from '../server/doc-store';

export function docApiPlugin(docRoot: string): Plugin {
  return {
    name: 'doc-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();

        try {
          const store = await getDocStore(docRoot);
          const url = new URL(req.url, 'http://localhost');

          if (url.pathname === '/api/docs') {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ root: store.getDocRoot(), docs: store.listDocs() }));
            return;
          }

          if (url.pathname === '/api/graph') {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(store.getGraph(url.searchParams)));
            return;
          }

          const docMatch = url.pathname.match(/^\/api\/docs\/(.+)$/);
          if (docMatch) {
            const id = decodeURIComponent(docMatch[1]!);
            const result = await store.getDocHtml(id);
            if (!result) {
              res.statusCode = 404;
              res.end(JSON.stringify({ error: 'Not found' }));
              return;
            }

            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                id: result.doc.id,
                title: result.doc.title,
                frontmatter: result.doc.frontmatter,
                relativePath: result.doc.relativePath,
                html: result.html,
              }),
            );
            return;
          }

          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Not found' }));
        } catch (error) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }));
        }
      });
    },
  };
}
