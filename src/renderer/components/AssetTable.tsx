import React, { useState, useEffect } from 'react';
import { formatBytes } from '../../shared/sizeFormat';
import { AssetFile, CompressionSettings, OptimizationParams, OptimizationRecommendation } from '../../shared/types';
import { Filter, AlertCircle, FileAudio, FileImage, Cpu, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import {
  buildTargetAwareOptimizationParams,
  estimateOptimizedSizeFromParams
} from '../../shared/optimizationProfiles';

interface AssetTableProps {
  files: AssetFile[];
  recommendations: OptimizationRecommendation[];
  compressionSettings: CompressionSettings;
  currentSizeBytes: number;
  targetSizeBytes: number;
  isAnalyzing: boolean;
  isOptimizing: boolean;
  onRunAnalysis: () => void;
  onRunOptimization: (selectedPaths: string[], overrideParams: Record<string, OptimizationParams>) => void;
}

export default function AssetTable({
  files,
  recommendations,
  compressionSettings,
  currentSizeBytes,
  targetSizeBytes,
  isAnalyzing,
  isOptimizing,
  onRunAnalysis,
  onRunOptimization
}: AssetTableProps) {
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [riskFilter, setRiskFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [collapsedFiles, setCollapsedFiles] = useState<Record<string, boolean>>({});
  const [hoverPreview, setHoverPreview] = useState<{ src: string; name: string; x: number; y: number } | null>(null);

  // 1. Map recommendations by path for fast indexing
  const recMap = React.useMemo(() => {
    const map = new Map<string, OptimizationRecommendation>();
    recommendations.forEach(r => map.set(r.path, r));
    return map;
  }, [recommendations]);

  // 2. Initialize default item selected conditions (auto select all except high risk and spine related)
  useEffect(() => {
    if (files.length > 0) {
      const pathsToSelect: string[] = [];
      files.forEach(f => {
        const rec = recMap.get(f.path);
        const risk = rec?.risk || 'low';
        const isHighRisk = risk === 'high';
        
        // Auto check safe paths (not high risk and not linked to Spine atlas)
        if (!isHighRisk && !f.isSpineRelated) {
          pathsToSelect.push(f.path);
        }
      });
      setSelectedPaths(pathsToSelect);
    } else {
      setSelectedPaths([]);
    }
  }, [files, recMap]);

  if (files.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-500">
        <AlertCircle className="h-10 w-10 mx-auto text-slate-700 mb-3" />
        <p className="text-sm">No files scanned yet. Enter or load a project repository to start scanning assets.</p>
      </div>
    );
  }

  // Double Check / Toggle item Checkbox
  const handleToggleSelect = (path: string) => {
    const file = files.find(f => f.path === path);
    if (!file || file.isSpineRelated || file.type === 'spine') {
      return;
    }

    if (selectedPaths.includes(path)) {
      setSelectedPaths(selectedPaths.filter(p => p !== path));
    } else {
      setSelectedPaths([...selectedPaths, path]);
    }
  };

  const handleSelectAll = (filteredFiles: AssetFile[]) => {
    const selectableFiles = filteredFiles.filter(f => !f.isSpineRelated && f.type !== 'spine');
    const filteredPaths = selectableFiles.map(f => f.path);
    const allOfFilteredSelected = filteredPaths.every(p => selectedPaths.includes(p));

    if (allOfFilteredSelected) {
      // Uncheck only those currently shown
      setSelectedPaths(selectedPaths.filter(p => !filteredPaths.includes(p)));
    } else {
      // Check all shown
      const uniqueNewSelected = Array.from(new Set([...selectedPaths, ...filteredPaths]));
      setSelectedPaths(uniqueNewSelected);
    }
  };

  const toggleCollapse = (path: string) => {
    setCollapsedFiles(prev => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  // Filter files based on Risk levels recommendation (if mapped)
  const filteredFiles = files.filter(f => {
    if (riskFilter === 'all') return true;
    const rec = recMap.get(f.path);
    const fileRisk = rec ? rec.risk : 'low'; // Unassigned defaults to low risk
    return fileRisk === riskFilter;
  });

  const targetRatio = currentSizeBytes > 0
    ? Math.max(0.3, Math.min(1, targetSizeBytes / currentSizeBytes))
    : 1;

  const buildSelectedParams = () => {
    const paramsByPath: Record<string, OptimizationParams> = {};
    for (const path of selectedPaths) {
      const file = files.find(f => f.path === path);
      if (!file || file.isSpineRelated || file.type === 'spine') {
        continue;
      }
      paramsByPath[path] = buildTargetAwareOptimizationParams(file, recMap.get(path), compressionSettings, targetRatio);
    }
    return paramsByPath;
  };

  const getRiskBadge = (risk: 'low' | 'medium' | 'high') => {
    switch (risk) {
      case 'high':
        return (
          <span className="text-red-500 font-bold flex items-center justify-center gap-1.5">
            <span className="text-red-500 text-xs">■</span>
            <span className="text-[10px] uppercase tracking-wider text-red-500/70 font-mono">High</span>
          </span>
        );
      case 'medium':
        return (
          <span className="text-yellow-500 font-bold flex items-center justify-center gap-1.5">
            <span className="text-yellow-500 text-xs">▲</span>
            <span className="text-[10px] uppercase tracking-wider text-yellow-500/70 font-mono">Med</span>
          </span>
        );
      default:
        return (
          <span className="text-green-500 font-bold flex items-center justify-center gap-1.5">
            <span className="text-green-500 text-xs">●</span>
            <span className="text-[10px] uppercase tracking-wider text-green-500/70 font-mono font-bold">Low</span>
          </span>
        );
    }
  };

  const getPreviewSrc = (file: AssetFile, size: 'thumb' | 'large' = 'thumb') => {
    const previewSize = size === 'large' ? 'large' : 'thumb';
    return `/api/asset-preview?path=${encodeURIComponent(file.path)}&size=${previewSize}`;
  };

  return (
    <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg overflow-hidden shadow-xl">
      {hoverPreview && (
        <div
          className="fixed z-[100] pointer-events-none bg-[#0F1115] border border-[#2A2E37] rounded-lg p-2 shadow-2xl shadow-black/40"
          style={{
            left: Math.min(hoverPreview.x + 18, window.innerWidth - 360),
            top: Math.min(hoverPreview.y + 18, window.innerHeight - 360)
          }}
        >
          <img
            src={hoverPreview.src}
            alt={hoverPreview.name}
            className="max-w-[320px] max-h-[320px] rounded object-contain bg-black/30"
          />
          <div className="mt-2 max-w-[320px] truncate text-[10px] font-mono text-gray-400">
            {hoverPreview.name}
          </div>
        </div>
      )}

      {/* Table Action Controls */}
      <div className="p-5 border-b border-[#2A2E37] bg-[#1F232B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Risk Filtering */}
        <div className="flex items-center space-x-3">
          <Filter className="h-4 w-4 text-gray-500" />
          <span className="text-xs font-medium text-gray-400">Risk Filter:</span>
          <div className="flex bg-[#0F1115] border border-[#2A2E37] p-0.5 rounded text-xs">
            {(['all', 'low', 'medium', 'high'] as const).map(risk => (
              <button
                id={`filter-${risk}`}
                key={risk}
                onClick={() => setRiskFilter(risk)}
                className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                  riskFilter === risk
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {risk}
              </button>
            ))}
          </div>
        </div>

        {/* Action Trigger Buttons */}
        <div className="flex items-center space-x-2.5 w-full sm:w-auto">
          <button
            id="btn-ai-analyze"
            onClick={onRunAnalysis}
            disabled={isAnalyzing || isOptimizing}
            className="flex-1 sm:flex-initial bg-[#16191E] hover:bg-[#2A2E37] border border-[#2A2E37] hover:text-white disabled:opacity-40 text-xs px-4.5 py-3 rounded font-bold uppercase tracking-widest text-[#E0E0E0] transition flex items-center justify-center space-x-2 hover:shadow-lg cursor-pointer leading-none"
          >
            <Sparkles className="h-4 w-4 text-blue-400" />
            <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Optimization Plan'}</span>
          </button>

          <button
            id="btn-execute-optimize"
            onClick={() => onRunOptimization(selectedPaths, buildSelectedParams())}
            disabled={isOptimizing || isAnalyzing || selectedPaths.length === 0}
            className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 disabled:bg-[#1F232B] disabled:text-gray-600 text-xs px-6 py-3 rounded font-bold uppercase tracking-widest text-white transition flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/10 cursor-pointer leading-none"
          >
            <Cpu className="h-4 w-4 text-white" />
            <span>{isOptimizing ? 'Optimizing...' : `Optimize Selected (${selectedPaths.length})`}</span>
          </button>
        </div>
      </div>

      {/* Actual Scanned Asset List */}
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#2A2E37] bg-[#1F232B] text-gray-500 uppercase font-bold tracking-wider">
              <th className="py-3 px-5 w-12 text-center">
                <input
                  type="checkbox"
                  className="rounded border-[#2A2E37] bg-[#0F1115] text-blue-400 focus:ring-blue-500 h-4 w-4 accent-blue-500"
                  checked={
                    filteredFiles.some(f => !f.isSpineRelated && f.type !== 'spine') &&
                    filteredFiles
                      .filter(f => !f.isSpineRelated && f.type !== 'spine')
                      .every(f => selectedPaths.includes(f.path))
                  }
                  onChange={() => handleSelectAll(filteredFiles)}
                />
              </th>
              <th className="py-3 px-4 w-16">Format</th>
              <th className="py-3 px-4">Asset Details & Path</th>
              <th className="py-3 px-4 text-center">Risk Factor</th>
              <th className="py-3 px-4 w-32 text-right">Size Before</th>
              <th className="py-3 px-4 w-32 text-right">Size After</th>
              <th className="py-3 px-4 w-32 text-right text-blue-400">Savings</th>
              <th className="py-3 px-4 w-12 text-center">More</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2E37]">
            {filteredFiles.map((file, idx) => {
              const rec = recMap.get(file.path);
              const isSelected = selectedPaths.includes(file.path);
              const isProtected = file.isSpineRelated || file.type === 'spine';
              
              // Fallback calculations if no local evaluation completed yet
              const risk = rec ? rec.risk : (file.isSpineRelated ? 'high' : 'low');
              const effectiveParams = buildTargetAwareOptimizationParams(file, rec, compressionSettings, targetRatio);
              const estCompressed = estimateOptimizedSizeFromParams(file, effectiveParams);
              const savedAmount = Math.max(0, file.sizeBytes - estCompressed);
              const actionLabel = rec ? rec.action : 'Pending Analysis..';
              const reason = rec ? rec.reason : 'Waiting for local evaluation to identify compression boundaries.';

              const isCollapsed = collapsedFiles[file.path] !== false; // collapsed by default

              return (
                <React.Fragment key={file.path}>
                  <tr className={`hover:bg-[#1F232B]/30 transition-colors ${isSelected ? 'bg-blue-900/5' : ''}`}>
                    <td className="py-3 px-5 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isProtected}
                        onChange={() => handleToggleSelect(file.path)}
                        className="rounded border-[#2A2E37] bg-[#0F1115] text-blue-400 focus:ring-blue-500 h-4 w-4 cursor-pointer accent-blue-500 disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex py-0.5 px-1.5 rounded bg-[#0F1115] border border-[#2A2E37] font-mono text-[9px] uppercase font-bold text-gray-400">
                        {file.extension}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2.5">
                        {file.type === 'image' ? (
                          <div
                            className="relative h-10 w-10 rounded border border-[#2A2E37] bg-[#0F1115] overflow-hidden shrink-0 flex items-center justify-center"
                            onMouseEnter={(event) => {
                              setHoverPreview({
                                src: getPreviewSrc(file, 'large'),
                                name: file.name,
                                x: event.clientX,
                                y: event.clientY
                              });
                            }}
                            onMouseMove={(event) => {
                              setHoverPreview((preview) => preview
                                ? { ...preview, x: event.clientX, y: event.clientY }
                                : preview);
                            }}
                            onMouseLeave={() => setHoverPreview(null)}
                            title="Hover to preview"
                          >
                            <img
                              src={getPreviewSrc(file)}
                              alt={file.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                event.currentTarget.style.display = 'none';
                              }}
                            />
                            <FileImage className="h-3.5 w-3.5 text-blue-400 absolute opacity-40" />
                          </div>
                        ) : (
                          <FileAudio className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                        )}
                        <span className="font-semibold text-gray-300 block truncate max-w-xs" title={file.name}>
                          {file.name}
                        </span>
                        {file.type === 'image' && (
                          <span className="text-[10px] text-gray-500 font-mono">
                            ({file.width}x{file.height}px)
                          </span>
                        )}
                        {file.isSpineRelated && (
                          <span className="text-[9px] bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-1.5 py-0.5 rounded font-mono font-bold leading-none shrink-0" title={file.referencedByAtlas ? `Referenced in Atlas: ${file.referencedByAtlas}` : 'Associated spine asset'}>
                            SPINE LOCKED
                          </span>
                        )}
                        {!!file.validationWarnings?.length && (
                          <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded font-mono font-bold leading-none shrink-0" title={file.validationWarnings.join('\n')}>
                            SPEC WARN
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500 block mt-0.5 truncate max-w-lg" title={file.path}>
                        {file.path}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-block">{getRiskBadge(risk)}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-gray-400">
                      {formatBytes(file.sizeBytes)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-green-400">
                      {formatBytes(estCompressed)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-blue-400">
                      {savedAmount > 0 ? `-${formatBytes(savedAmount)}` : '0 Bytes'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggleCollapse(file.path)}
                        className="p-1 rounded text-gray-500 hover:text-gray-300 transition cursor-pointer"
                      >
                        {isCollapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
                      </button>
                    </td>
                  </tr>

                  {/* Expandable Strategy Details */}
                  {!isCollapsed && (
                    <tr className="bg-[#0F1115]/40">
                      <td colSpan={8} className="py-3 px-12 border-t border-[#2A2E37]">
                        <div className="bg-[#0F1115] border border-[#2A2E37] rounded-lg p-4 text-[#E0E0E0] text-xs">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 space-y-1">
                              <span className="text-[10px] uppercase tracking-wider text-gray-500 font-mono font-bold">Recommended strategy:</span>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="bg-blue-500/10 text-blue-400 font-mono border border-blue-500/20 px-2.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">
                                  {actionLabel}
                                </span>
                              </div>
                              <p className="text-gray-400 leading-relaxed mt-2 text-xs">{reason}</p>
                              {!!file.validationWarnings?.length && (
                                <div className="mt-3 space-y-1.5">
                                  {file.validationWarnings.map((warning, warningIndex) => (
                                    <div key={warningIndex} className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded px-2.5 py-1.5">
                                      {warning}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="bg-[#16191E] border border-[#2A2E37] rounded p-3 space-y-2">
                              <span className="text-[10px] uppercase tracking-wider text-gray-500 font-mono font-bold">Configured parameters:</span>
                              <div className="space-y-1 text-[11px] font-mono text-gray-400">
                                <div>Quality: {effectiveParams.quality || 'Auto'}</div>
                                <div>Downscaling: {effectiveParams.resizeRatio || 'No resize'}</div>
                                {effectiveParams.targetFormat && <div>Format: {effectiveParams.targetFormat}</div>}
                                {effectiveParams.bitrate && <div>Bitrate: {effectiveParams.bitrate}</div>}
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
