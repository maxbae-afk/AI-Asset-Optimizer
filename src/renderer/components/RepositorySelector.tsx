import React, { useState } from 'react';
import { FolderGit, Search, Loader2 } from 'lucide-react';

interface RepositorySelectorProps {
  onScan: (path: string) => void;
  isLoading: boolean;
  defaultPath: string;
}

export default function RepositorySelector({ onScan, isLoading, defaultPath }: RepositorySelectorProps) {
  const [repoPath, setRepoPath] = useState(defaultPath);

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (repoPath.trim() && !isLoading) {
      onScan(repoPath.trim());
    }
  };

  const loadDemoDir = () => {
    setRepoPath(defaultPath);
    onScan(defaultPath);
  };

  return (
    <div className="bg-[#16191E] border border-[#2A2E37] p-6 rounded-lg">
      <div className="flex items-center space-x-2 mb-4">
        <FolderGit className="h-4 w-4 text-blue-400" />
        <label className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Project Repository Location</label>
      </div>

      <form onSubmit={handleScanSubmit} className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input
              id="repo-path-input"
              type="text"
              className="w-full bg-[#0F1115] border border-[#2A2E37] rounded px-4 py-2.5 text-xs font-mono text-blue-300 focus:outline-none focus:border-blue-500 transition placeholder-slate-600"
              placeholder="e.g. ./demo-repo or absolute path to local git workspace"
              value={repoPath}
              onChange={(e) => setRepoPath(e.target.value)}
              disabled={isLoading}
            />
            {repoPath && (
              <span className="absolute right-3 top-3 text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-mono font-bold tracking-wider">
                LOCAL
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <button
              id="btn-scan-repository"
              type="submit"
              disabled={isLoading || !repoPath.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-[#1F232B] disabled:text-gray-500 px-6 py-2.5 rounded text-xs font-bold uppercase tracking-widest text-white transition flex items-center justify-center space-x-2 whitespace-nowrap cursor-pointer shadow-md shadow-blue-900/10"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <Search className="h-3.5 w-3.5" />
                  <span>Scan Assets</span>
                </>
              )}
            </button>

            <button
              id="btn-load-demo"
              type="button"
              onClick={loadDemoDir}
              disabled={isLoading}
              className="bg-[#1F232B] hover:bg-[#2A2E37] border border-[#2A2E37] disabled:opacity-50 px-4 py-2.5 rounded text-xs font-semibold text-gray-300 transition cursor-pointer"
              title="Load default pre-bundled demo repository workspace"
            >
              Load Demo
            </button>
          </div>
        </div>

        <p className="text-[11px] text-gray-500 leading-normal">
          💡 <strong className="text-gray-400">Pro-tip:</strong> AI Asset Optimizer scans recursively. Click <span className="text-blue-400 font-mono font-bold">"Load Demo"</span> to load mock sprites, high-res scenery backgrounds, large wav tracks, and Spine atlas skeletons generated fresh on your sandboxed workspace!
        </p>
      </form>
    </div>

  );
}
