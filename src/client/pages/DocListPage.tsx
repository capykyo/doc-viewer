import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { DocSummary } from '../../types/doc';

const MODE_LABELS: Record<string, string> = {
  adr: 'ADR',
  discussion: 'Discussion',
  note: 'Note',
};

export function DocListPage() {
  const [docs, setDocs] = useState<DocSummary[]>([]);
  const [root, setRoot] = useState('');
  const [mode, setMode] = useState('');
  const [project, setProject] = useState('');
  const [topic, setTopic] = useState('');

  useEffect(() => {
    fetch('/api/docs')
      .then((res) => res.json())
      .then((data: { root: string; docs: DocSummary[] }) => {
        setRoot(data.root);
        setDocs(data.docs);
      });
  }, []);

  const projects = useMemo(() => [...new Set(docs.flatMap((doc) => doc.projects))].sort(), [docs]);
  const topics = useMemo(() => [...new Set(docs.flatMap((doc) => doc.topics))].sort(), [docs]);

  const filtered = docs.filter((doc) => {
    if (mode && doc.mode !== mode) return false;
    if (project && !doc.projects.includes(project)) return false;
    if (topic && !doc.topics.includes(topic)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">文档列表</h1>
        <p className="mt-1 text-sm text-slate-400">内容根目录：{root || '…'}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded bg-slate-800 px-3 py-2 text-sm">
          <option value="">全部 mode</option>
          <option value="adr">adr</option>
          <option value="discussion">discussion</option>
          <option value="note">note</option>
        </select>
        <select value={project} onChange={(e) => setProject(e.target.value)} className="rounded bg-slate-800 px-3 py-2 text-sm">
          <option value="">全部 project</option>
          {projects.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded bg-slate-800 px-3 py-2 text-sm">
          <option value="">全部 topic</option>
          {topics.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
        {filtered.map((doc) => (
          <li key={doc.id} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-900/60">
            <div>
              <Link to={`/doc/${encodeURIComponent(doc.id)}`} className="font-medium text-sky-400 hover:underline">
                {doc.id}: {doc.title}
                {doc.created && (
                  <span className="ml-2 font-normal text-slate-500">{doc.created}</span>
                )}
              </Link>
              <p className="mt-1 text-xs text-slate-500">{doc.relativePath}</p>
            </div>
            <div className="flex shrink-0 gap-2 text-xs">
              <span className="rounded bg-slate-800 px-2 py-1">{MODE_LABELS[doc.mode] ?? doc.mode}</span>
              <span className="rounded bg-slate-800 px-2 py-1">{doc.status}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
