import React from 'react';
import { AlertTriangle, CheckCircle2, FileText, Info, XCircle } from 'lucide-react';
import { OptimizationResult } from '../../shared/types';
import { formatBytes } from '../../shared/sizeFormat';

interface OptimizationResultModalProps {
  isOpen: boolean;
  results: OptimizationResult[];
  reportPath: string;
  onClose: () => void;
}

function getStatus(result: OptimizationResult): 'success' | 'skipped' | 'failed' {
  if (!result.success) return 'failed';
  if (result.savedBytes <= 0) return 'skipped';
  return 'success';
}

export default function OptimizationResultModal({
  isOpen,
  results,
  reportPath,
  onClose
}: OptimizationResultModalProps) {
  if (!isOpen) {
    return null;
  }

  const successResults = results.filter((result) => getStatus(result) === 'success');
  const skippedResults = results.filter((result) => getStatus(result) === 'skipped');
  const failedResults = results.filter((result) => getStatus(result) === 'failed');
  const totalSaved = successResults.reduce((sum, result) => sum + result.savedBytes, 0);

  return (
    <div className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[86vh] bg-[#16191E] border border-[#2A2E37] rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="p-6 border-b border-[#2A2E37] bg-[#1F232B] flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Optimization Results</h2>
            <p className="text-xs text-gray-400 mt-1">
              최적화 완료 결과입니다. 성공, 스킵, 실패 항목을 분리해서 확인하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 transition p-1 rounded"
            title="Close"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="bg-[#0F1115] border border-[#2A2E37] rounded-lg p-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500">Saved</span>
              <div className="text-lg font-mono font-bold text-green-400 mt-1">-{formatBytes(totalSaved)}</div>
            </div>
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-green-400">Success</span>
              <div className="text-lg font-mono font-bold text-green-400 mt-1">{successResults.length}</div>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-amber-400">Skipped</span>
              <div className="text-lg font-mono font-bold text-amber-400 mt-1">{skippedResults.length}</div>
            </div>
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-red-400">Failed</span>
              <div className="text-lg font-mono font-bold text-red-400 mt-1">{failedResults.length}</div>
            </div>
          </div>

          {reportPath && (
            <div className="bg-[#0F1115] border border-[#2A2E37] rounded-lg px-4 py-3 flex items-center gap-2 text-xs text-gray-400 font-mono">
              <FileText className="h-4 w-4 text-blue-400 shrink-0" />
              <span className="truncate">Report: {reportPath}</span>
            </div>
          )}

          <div className="space-y-2">
            {results.map((result) => {
              const status = getStatus(result);
              const fileName = result.path.split(/[\\/]/).pop() || result.path;

              return (
                <div
                  key={result.path}
                  className="bg-[#0F1115] border border-[#2A2E37] rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex items-start gap-3">
                    {status === 'success' && <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0 mt-0.5" />}
                    {status === 'skipped' && <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />}
                    {status === 'failed' && <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-200 truncate">{fileName}</span>
                        <span
                          className={`text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded border ${
                            status === 'success'
                              ? 'bg-green-500/10 text-green-400 border-green-500/20'
                              : status === 'skipped'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 font-mono truncate mt-1">{result.path}</div>
                      {(status === 'skipped' || status === 'failed') && (
                        <div className="text-[11px] text-gray-400 mt-2">
                          {result.error || 'Optimized output was not smaller than original.'}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs shrink-0">
                    <div className={status === 'success' ? 'text-green-400' : status === 'skipped' ? 'text-amber-400' : 'text-red-400'}>
                      {status === 'success' ? `-${formatBytes(result.savedBytes)}` : status === 'skipped' ? '0 Bytes' : 'Failed'}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-1">
                      {formatBytes(result.originalSize)} → {formatBytes(result.optimizedSize)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-[#2A2E37] bg-[#0F1115] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-widest px-5 py-2.5 rounded transition"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
