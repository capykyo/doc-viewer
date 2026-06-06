import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { DocFrontmatter } from '../../types/doc';

interface DocResponse {
  id: string;
  title: string;
  frontmatter: DocFrontmatter;
  relativePath: string;
  html: string;
}

export function DocPage() {
  const { id } = useParams();
  const [doc, setDoc] = useState<DocResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    fetch(`/api/docs/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Document not found');
        return res.json() as Promise<DocResponse>;
      })
      .then(setDoc)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  if (!doc) {
    return <p className="text-slate-400">加载中…</p>;
  }

  return (
    <article className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">
          ← 返回列表
        </Link>
        <h1 className="mt-2 text-2xl font-bold">
          {doc.id}: {doc.title}
        </h1>
        <p className="mt-1 text-sm text-slate-400">{doc.relativePath}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-4 text-sm md:grid-cols-4">
        <div>
          <dt className="text-slate-500">mode</dt>
          <dd>{doc.frontmatter.mode}</dd>
        </div>
        <div>
          <dt className="text-slate-500">status</dt>
          <dd>{doc.frontmatter.status}</dd>
        </div>
        <div>
          <dt className="text-slate-500">projects</dt>
          <dd>{doc.frontmatter.projects?.join(', ') || '—'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">topics</dt>
          <dd>{doc.frontmatter.topics?.join(', ') || '—'}</dd>
        </div>
      </dl>

      <div className="prose prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: doc.html }} />
    </article>
  );
}
