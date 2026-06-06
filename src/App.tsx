import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { DocListPage } from './client/pages/DocListPage';
import { DocPage } from './client/pages/DocPage';
import { GraphPage } from './client/pages/GraphPage';

const HEADER_H = 'h-11';

export default function App() {
  const location = useLocation();
  const isGraph = location.pathname === '/graph';

  return (
    <div className="flex h-screen flex-col overflow-hidden" style={{ background: isGraph ? '#1e1e1e' : undefined }}>
      <header
        className={`${HEADER_H} shrink-0 border-b ${isGraph ? 'border-white/10 bg-[#1e1e1e]' : 'border-slate-800 bg-slate-900/80 backdrop-blur'}`}
      >
        <div className="flex h-full w-full items-center gap-6 px-4">
          <span className="font-semibold text-slate-100">doc-viewer</span>
          <nav className="flex gap-4 text-sm">
            <NavLink
              to="/"
              className={({ isActive }) => (isActive ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200')}
            >
              文档
            </NavLink>
            <NavLink
              to="/graph"
              className={({ isActive }) => (isActive ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200')}
            >
              关系图
            </NavLink>
          </nav>
        </div>
      </header>

      <main
        className={
          isGraph
            ? 'min-h-0 flex-1 overflow-hidden'
            : 'mx-auto min-h-0 w-full max-w-6xl flex-1 overflow-auto px-4 py-6'
        }
      >
        <Routes>
          <Route path="/" element={<DocListPage />} />
          <Route path="/doc/:id" element={<DocPage />} />
          <Route path="/graph" element={<GraphPage />} />
        </Routes>
      </main>
    </div>
  );
}
