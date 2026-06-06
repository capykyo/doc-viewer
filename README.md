# doc-viewer

Local Markdown browser and document relationship graph for ADR-style repositories.

## Requirements

- Node.js >= 20
- pnpm >= 10

## Install

```bash
pnpm install
```

## Dev

Point at a Markdown content root (e.g. `discuss`):

```bash
pnpm dev -- --root ../discuss

# or
DOC_ROOT=../discuss pnpm dev
```

Open http://localhost:5174

## Generate indices

Regenerate `adr/README.md` from frontmatter in the content repo:

```bash
pnpm generate-indices -- --root ../discuss
```

Multi-dimensional browsing (by project / topic / mode) is provided by doc-viewer, not static files in `indices/`.

Classification registry (`projects` / `topics` slugs) remains in `indices/README.md` — edit manually.

## Features (MVP)

- `/` — document list with mode / project / topic filters
- `/doc/:id` — rendered Markdown + frontmatter summary
- `/graph` — Cytoscape relationship graph with explicit / implicit edge toggles

## Content repo config

Optional `.docviewer.yaml` in the content root. See [viewer.config.example.yaml](./viewer.config.example.yaml).

## Stack

| Layer | Package | Version |
|-------|---------|---------|
| Package manager | pnpm | 10.22.0 |
| Dev server | vite | 6.3.5 |
| UI | react | 19.1.0 |
| Router | react-router-dom | 7.6.2 |
| CSS | tailwindcss | 3.4.17 |
| MD | gray-matter + remark/rehype | see package.json |
| Graph | cytoscape | 3.31.2 |

All dependency versions are pinned in `package.json`.

## Related

- [ADR-0003](../discuss/adr/0003-adopt-doc-viewer.md)
