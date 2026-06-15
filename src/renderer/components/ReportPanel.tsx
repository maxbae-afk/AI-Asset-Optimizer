import React, { useState } from 'react';
import { formatBytes } from '../../shared/sizeFormat';
import { OptimizationResult } from '../../shared/types';
import { CheckCircle2, ChevronRight, AlertTriangle, FileText, Download, GitBranch, FolderOpen } from 'lucide-react';

interface ReportPanelProps {
  results: OptimizationResult[];
  reportPath: string;
  reportMarkdown: string;
  gitDiff: string;
  backupFilesList: string[];
  backupPath: string;
  onOpenBackupFolder: () => void;
  onSaveReportLocal: () => void;
}

export default function ReportPanel({
  results,
  reportPath,
  reportMarkdown,
  gitDiff,
  backupFilesList,
  backupPath,
  onOpenBackupFolder,
  onSaveReportLocal
}: ReportPanelProps) {
  const [activeTab, setActiveTab] = useState<'metrics' | 'markdown' | 'git' | 'backups'>('metrics');

  if (results.length === 0) {
    return null;
  }

  const successCount = results.filter(r => r.success).length;
  const failureCount = results.length - successCount;
  const totalBefore = results.reduce((acc, r) => acc + (r.success ? r.originalSize : 0), 0);
  const totalAfter = results.reduce((acc, r) => acc + (r.success ? r.optimizedSize : 0), 0);
  const totalSaved = results.reduce((acc, r) => acc + (r.success ? r.savedBytes : 0), 0);
  
  const compressionRatio = totalBefore > 0 
    ? ((totalSaved / totalBefore) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg overflow-hidden shadow-xl mt-6">
      <div className="bg-[#0F1115] px-6 py-4 border-b border-[#2A2E37] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            📊 Optimization Report Results
            <span className="text-[10px] bg-green-500/10 text-green-400 border border-green-500/25 px-2.5 py-0.5 rounded font-mono font-bold">
              Ready
            </span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">Logged safely under backup folder</p>
        </div>

        <div className="flex items-center space-x-2.5 w-full sm:w-auto">
          <button
            id="btn-open-backup-dir"
            onClick={onOpenBackupFolder}
            className="flex-1 sm:flex-initial bg-[#1F232B] hover:bg-[#2A2E37] text-xs text-gray-300 font-semibold px-4 py-2.5 rounded flex items-center justify-center space-x-1.5 transition leading-none cursor-pointer border border-[#2A2E37]"
          >
            <FolderOpen className="h-3.5 w-3.5 text-blue-400" />
            <span>Open Backup Folder</span>
          </button>

          <button
            id="btn-save-report-local"
            onClick={onSaveReportLocal}
            className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-xs text-white font-bold uppercase tracking-widest px-4 py-2.5 rounded flex items-center justify-center space-x-1.5 transition leading-none cursor-pointer shadow-md shadow-blue-500/10"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Report MD</span>
          </button>
        </div>
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-[#2A2E37] bg-[#0F1115]/30 px-4">
        {(['metrics', 'markdown', 'git', 'backups'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-3.5 px-4 text-[10px] font-bold uppercase tracking-widest border-b-2 transition cursor-pointer -mb-px ${
              activeTab === tab
                ? 'border-blue-500 text-blue-400 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab === 'metrics' && '📈 Summary'}
            {tab === 'markdown' && '📝 Markdown Copy'}
            {tab === 'git' && '🌿 Git Tree Status'}
            {tab === 'backups' && '📁 Backup Check'}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* Tab 1: Summary Statistics */}
        {activeTab === 'metrics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center">
              <div className="bg-[#0F1115] border border-[#2A2E37] p-5 rounded">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 block mb-1">Total Savings</span>
                <span className="text-lg font-bold font-mono text-green-400">-{formatBytes(totalSaved)}</span>
              </div>
              <div className="bg-[#0F1115] border border-[#2A2E37] p-5 rounded">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 block mb-1">Reduction rate</span>
                <span className="text-lg font-bold font-mono text-white">{compressionRatio}%</span>
              </div>
              <div className="bg-[#0F1115] border border-[#2A2E37] p-5 rounded">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 block mb-1">Success files</span>
                <span className="text-lg font-bold font-mono text-blue-400">{successCount} / {results.length}</span>
              </div>
              <div className="bg-[#0F1115] border border-[#2A2E37] p-5 rounded">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500 block mb-1">Failed ops</span>
                <span className={`text-lg font-bold font-mono ${failureCount > 0 ? 'text-red-400' : 'text-gray-600'}`}>{failureCount}</span>
              </div>
            </div>

            {/* List details */}
            <div className="space-y-3">
              <h3 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Modified File Results detail</h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {results.map((r, i) => {
                  return (
                    <div key={i} className="bg-[#0F1115] border border-[#2A2E37] p-3 rounded flex items-center justify-between text-xs gap-4 font-mono">
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          {r.success ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                          )}
                          <span className="font-semibold text-gray-300 block truncate" title={r.path}>
                            {r.path.split('/').pop()}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-500 block mt-1 truncate">{r.path}</span>
                      </div>

                      <div className="text-right shrink-0">
                        {r.success ? (
                          <>
                            <span className="text-green-500 font-bold block">-{formatBytes(r.savedBytes)}</span>
                            <span className="text-[10px] text-gray-500 block mt-0.5">
                              {formatBytes(r.originalSize)} → {formatBytes(r.optimizedSize)}
                            </span>
                          </>
                        ) : (
                          <span className="text-red-400 font-semibold block animate-pulse" title={r.error}>Failed: {r.error}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Full MD Output */}
        {activeTab === 'markdown' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs bg-[#1F232B] border border-[#2A2E37] px-4 py-2 rounded-t">
              <span className="text-gray-400 flex items-center gap-1.5 font-mono"><FileText className="h-3.5 w-3.5 text-blue-400" /> optimization-report.md</span>
              <span className="text-[10px] text-gray-500">Auto-saved at backup</span>
            </div>
            <textarea
              readOnly
              className="w-full h-80 bg-[#0F1115] border border-[#2A2E37] rounded-b p-4 text-xs font-mono text-gray-300 focus:outline-none focus:border-[#2A2E37]"
              value={reportMarkdown}
            />
          </div>
        )}

        {/* Tab 3: Git Status/Diff summaries */}
        {activeTab === 'git' && (
          <div className="space-y-4 font-mono">
            <div className="flex items-center space-x-2 mb-2">
              <GitBranch className="h-4 w-4 text-blue-400" />
              <h3 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Git Working Tree status</h3>
            </div>
            <div className="bg-[#0F1115] border border-[#2A2E37] rounded p-4 max-h-[300px] overflow-y-auto text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">
              {gitDiff ? gitDiff : "No modified git differences found in current tracking directory root."}
            </div>
          </div>
        )}

        {/* Tab 4: Backups directory tracking list */}
        {activeTab === 'backups' && (
          <div className="space-y-4 font-mono">
            <div className="bg-[#0F1115] border border-[#2A2E37] rounded p-4 space-y-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block mb-1">Local backup destination:</span>
                <span className="text-xs text-blue-400 font-semibold block break-all">{backupPath}</span>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block mb-2">Backed-up Original Assets:</span>
                {backupFilesList.length === 0 ? (
                  <span className="text-xs text-gray-500 italic">No original backups archived inside backup directory.</span>
                ) : (
                  <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                    {backupFilesList.map((file, i) => (
                      <div key={i} className="flex items-center space-x-2 text-xs text-gray-400 border border-[#2A2E37]/65 bg-[#16191E] px-3 py-2 rounded">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
                        <span className="text-gray-300 truncate block" title={file}>{file}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
