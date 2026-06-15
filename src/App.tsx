import React, { useState, useEffect } from 'react';
import Header from './renderer/components/Header';
import RepositorySelector from './renderer/components/RepositorySelector';
import SizeSummary from './renderer/components/SizeSummary';
import AssetBreakdownChart from './renderer/components/AssetBreakdownChart';
import TargetSizeSlider from './renderer/components/TargetSizeSlider';
import CompressionControls from './renderer/components/CompressionControls';
import AssetTable from './renderer/components/AssetTable';
import ReportPanel from './renderer/components/ReportPanel';
import OptimizationOverlay from './renderer/components/OptimizationOverlay';
import OptimizationResultModal from './renderer/components/OptimizationResultModal';
import { AssetFile, CompressionSettings, OptimizationParams, OptimizationRecommendation, OptimizationResult } from './shared/types';
import { AlertCircle, Terminal, HelpCircle, HardDriveDownload } from 'lucide-react';
import { formatBytes } from './shared/sizeFormat';
import {
  buildTargetAwareOptimizationParams,
  DEFAULT_COMPRESSION_SETTINGS,
  deriveRecommendedSettings,
  estimateOptimizedSize
} from './shared/optimizationProfiles';

// Preload imports
import './preload/preload';

export default function App() {
  const [defaultDemoPath, setDefaultDemoPath] = useState('');
  
  const [repoRoot, setRepoRoot] = useState('');
  const [isGit, setIsGit] = useState(false);
  const [scannedFiles, setScannedFiles] = useState<AssetFile[]>([]);
  const [recommendations, setRecommendations] = useState<OptimizationRecommendation[]>([]);
  const [warnings, setWarnings] = useState<{ path: string; message: string }[]>([]);
  
  const [targetSize, setTargetSize] = useState<number>(0);
  const [compressionSettings, setCompressionSettings] = useState<CompressionSettings>(DEFAULT_COMPRESSION_SETTINGS);
  const [isScanning, setIsScanning] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  // Results & Reports section
  const [opResults, setOpResults] = useState<OptimizationResult[]>([]);
  const [reportPath, setReportPath] = useState('');
  const [reportMarkdown, setReportMarkdown] = useState('');
  const [gitDiff, setGitDiff] = useState('');
  const [backupFilesList, setBackupFilesList] = useState<string[]>([]);
  const [backupPath, setBackupPath] = useState('');
  const [showResultModal, setShowResultModal] = useState(false);
  const [modalResults, setModalResults] = useState<OptimizationResult[]>([]);
  const [modalReportPath, setModalReportPath] = useState('');

  // UI Toast alert indicators
  const [alertMsg, setAlertMsg] = useState<{ type: 'error' | 'success' | 'warn'; text: string } | null>(null);

  // On mount check key details from backend
  useEffect(() => {
    fetch('/api/config-status')
      .then(res => res.json())
      .then(data => {
        setDefaultDemoPath(data.defaultDemoPath);
        // Default select repository target on mount
        setRepoRoot(data.defaultDemoPath);
      })
      .catch(e => {
        console.error("Failed to query config key statuses:", e);
      });
  }, []);

  const triggerToast = (type: 'error' | 'success' | 'warn', text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => {
      setAlertMsg(prev => prev && prev.text === text ? null : prev);
    }, 5500);
  };

  // Compute total byte sizes
  const totalAssetSize = scannedFiles.reduce((acc, f) => acc + f.sizeBytes, 0);

  // Compute current estimated reduction rate savings
  const recMap = React.useMemo(() => {
    const map = new Map<string, OptimizationRecommendation>();
    recommendations.forEach((recommendation) => map.set(recommendation.path, recommendation));
    return map;
  }, [recommendations]);

  const totalSuggestedSavingBytes = scannedFiles.reduce((acc, file) => {
    if (file.isSpineRelated || file.type === 'spine') {
      return acc;
    }

    const estimatedAfter = estimateOptimizedSize(file, recMap.get(file.path), compressionSettings);
    return acc + Math.max(0, file.sizeBytes - estimatedAfter);
  }, 0);

  const recommendedCompressionSettings = React.useMemo(
    () => deriveRecommendedSettings(recommendations),
    [recommendations]
  );

  // IPC CALL: Scan files recursion
  const handleScanRepository = async (pathTarget: string) => {
    setIsScanning(true);
    setScannedFiles([]);
    setRecommendations([]);
    setOpResults([]);
    setHasAnalyzed(false);
    
    try {
      const ipc = (window as any).ipcRenderer;
      
      // 1. Confirm Repository Folder targets via select
      const selectResult = await ipc.invoke('selectRepositoryFolder', { folderPath: pathTarget });
      if (!selectResult.success) {
        throw new Error(selectResult.error);
      }

      setRepoRoot(selectResult.path);
      setIsGit(selectResult.isGit);

      // 2. Perform real recursive scanner indexation
      const scanResult = await ipc.invoke('scanAssets', { repoRoot: selectResult.path });
      if (scanResult.success) {
        setScannedFiles(scanResult.assets);
        setIsGit(scanResult.isGit);
        
        // Auto initialize target size to 80%
        const initialTargetBytes = Math.round(scanResult.assets.reduce((acc: number, f: any) => acc + f.sizeBytes, 0) * 0.8);
        setTargetSize(initialTargetBytes);

        triggerToast('success', `Repository scan completed successfully. Loaded ${scanResult.assets.length} assets!`);
      } else {
        throw new Error(scanResult.error);
      }
    } catch (e) {
      triggerToast('error', `Repository scanning failed: ${(e as Error).message}`);
    } finally {
      setIsScanning(false);
    }
  };

  // IPC CALL: Run local strategy assessment
  const handleRunAnalysis = async () => {
    if (scannedFiles.length === 0) return;
    setIsAnalyzing(true);
    setRecommendations([]);

    try {
      const ipc = (window as any).ipcRenderer;
      const result = await ipc.invoke('analyzeAssets', {
        repoRoot,
        totalAssetSize,
        targetSize,
        files: scannedFiles
      });

      if (result.success) {
        setRecommendations(result.data.recommendations || []);
        setWarnings(result.data.warnings || []);
        setHasAnalyzed(true);

        triggerToast('success', 'Local optimization plan calculated successfully!');
      } else {
        throw new Error(result.error);
      }
    } catch (e) {
      triggerToast('error', `Optimization analysis failed: ${(e as Error).message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // IPC CALL: Execute optimization compression
  const handleRunOptimization = async (selectedPaths: string[], overrideParams: Record<string, OptimizationParams>) => {
    if (selectedPaths.length === 0) return;

    const safeSelectedPaths = selectedPaths.filter((p) => {
      const file = scannedFiles.find(assetFile => assetFile.path === p);
      return file && !file.isSpineRelated && file.type !== 'spine';
    });

    if (safeSelectedPaths.length === 0) {
      triggerToast('warn', 'No safe files selected. Spine assets are locked and excluded.');
      return;
    }

    const normalizedRepoRoot = repoRoot.replace(/\//g, '\\');
    const assetsIndex = normalizedRepoRoot.toLowerCase().indexOf('\\assets');
    const backupBase = assetsIndex >= 0 ? normalizedRepoRoot.slice(0, assetsIndex) : normalizedRepoRoot;
    const expectedBackupPath = `${backupBase}\\.asset-optimizer-backup`;
    const shouldContinue = window.confirm(
      `최적화를 시작하기 전에 원본 파일을 백업합니다.\n\n` +
      `백업 위치:\n${expectedBackupPath}\n\n` +
      `백업 폴더는 assets 폴더 밖에 생성됩니다.\n` +
      `선택된 ${safeSelectedPaths.length}개 파일을 최적화할까요?`
    );

    if (!shouldContinue) {
      return;
    }

    setIsOptimizing(true);
    triggerToast('success', `Processing optimization queue for ${safeSelectedPaths.length} files...`);

    try {
      const targetRatio = totalAssetSize > 0 ? Math.max(0.3, Math.min(1, targetSize / totalAssetSize)) : 1;

      // Build selected parameters mapping
      const selections = safeSelectedPaths.map(p => {
        const rec = recommendations.find(r => r.path === p);
        const file = scannedFiles.find(assetFile => assetFile.path === p);
        const params = overrideParams[p] || (file
          ? buildTargetAwareOptimizationParams(file, rec, compressionSettings, targetRatio)
          : { quality: 80 });

        return {
          path: p,
          action: rec ? rec.action : 'compress',
          params
        };
      });

      const ipc = (window as any).ipcRenderer;
      const optResult = await ipc.invoke('optimizeSelectedAssets', {
        repoRoot,
        selections
      });

      if (optResult.success) {
        setOpResults(optResult.results);
        setReportPath(optResult.reportPath);
        setModalResults(optResult.results);
        setModalReportPath(optResult.reportPath);
        setShowResultModal(true);

        // Fetch save Markdown reports content
        const savedMdResult = await ipc.invoke('saveReport', {
          repoRoot,
          reportPath: optResult.reportPath
        });
        if (savedMdResult.success) {
          setReportMarkdown(savedMdResult.content);
        }

        // Fetch updated Git worktree differences status
        const gitResult = await ipc.invoke('getGitDiffSummary', { repoRoot });
        if (gitResult.success) {
          setGitDiff(gitResult.diff.summary || '');
        }

        // Fetch back up folders elements
        await handleOpenBackupFolder();

        // Reload asset storage states after compression completes
        const scanResult = await ipc.invoke('scanAssets', { repoRoot });
        if (scanResult.success) {
          setScannedFiles(scanResult.assets);
        }

        triggerToast('success', `Safety compression completed successfully! Backed-up original files preserved.`);
      } else {
        throw new Error(optResult.error);
      }
    } catch (e) {
      triggerToast('error', `Optimization execution failed: ${(e as Error).message}`);
    } finally {
      setIsOptimizing(false);
    }
  };

  // IPC CALL: Open Backup folder files listing
  const handleOpenBackupFolder = async () => {
    try {
      const ipc = (window as any).ipcRenderer;
      const result = await ipc.invoke('openBackupFolder', { repoRoot });
      if (result.success) {
        setBackupFilesList(result.files);
        setBackupPath(result.backupPath);
        triggerToast('success', `Backup folder index loaded. Preserving ${result.files.length} originals.`);
      } else {
        setBackupPath(result.backupPath);
        setBackupFilesList([]);
        triggerToast('warn', result.error || 'Backup folder list is empty.');
      }
    } catch (e) {
      triggerToast('error', `Could not access backup archives: ${(e as Error).message}`);
    }
  };

  // Simulate local file saving on browser side download trigger
  const handleSaveReportLocal = () => {
    if (!reportMarkdown) return;
    const element = document.createElement("a");
    const file = new Blob([reportMarkdown], { type: 'text/markdown;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = "optimization-completed-report.md";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    triggerToast('success', 'Report Markdown downloaded successfully to downloads path!');
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#E0E0E0] font-sans flex flex-col selection:bg-blue-600/30 selection:text-white">
      {/* Dynamic Floating Notification */}
      <OptimizationOverlay isVisible={isOptimizing} />
      <OptimizationResultModal
        isOpen={showResultModal}
        results={modalResults}
        reportPath={modalReportPath}
        onClose={() => setShowResultModal(false)}
      />

      {alertMsg && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-start space-x-3 p-4 rounded border font-mono ${
            alertMsg.type === 'error'
              ? 'bg-[#16191E] border-red-500/30 text-red-400'
              : alertMsg.type === 'warn'
              ? 'bg-[#16191E] border-yellow-500/30 text-yellow-500 focus:outline-none'
              : 'bg-[#16191E] border-green-500/30 text-green-400'
          }`}>
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider">{alertMsg.type}</p>
              <p className="text-xs text-gray-300 mt-1">{alertMsg.text}</p>
            </div>
          </div>
        </div>
      )}

      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        
        {/* Onboarding info for Sandbox testing */}
        <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5 max-w-3xl">
            <h3 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest flex items-center gap-1.5">
              <Terminal className="h-4 w-4 text-blue-400" /> Sandboxed Execution Environment
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Because Native CLI processes run securely on the cloud container side, scans, real metadata extractions, backups and format transcodings operate directly on your persistent workspace storage. Feel free to load custom projects or test right away.
            </p>
          </div>
          <div className="shrink-0 flex gap-2">
            <button
              onClick={() => handleScanRepository(repoRoot || defaultDemoPath)}
              className="bg-blue-600 hover:bg-blue-700 text-xs px-4 py-2.5 rounded font-bold uppercase tracking-wider text-white transition flex items-center gap-1.5 leading-none cursor-pointer shadow-md shadow-blue-900/10"
            >
              <HardDriveDownload className="h-4 w-4" />
              <span>Load Demo & Scan</span>
            </button>
          </div>
        </div>

        {/* 1. Repository Selection */}
        <RepositorySelector
          onScan={handleScanRepository}
          isLoading={isScanning}
          defaultPath={defaultDemoPath || './demo-repo'}
        />

        {scannedFiles.length > 0 && (
          <>
            {/* 2. Numeric Statistics Summary */}
            <SizeSummary
              currentSizeBytes={totalAssetSize}
              targetSizeBytes={targetSize}
              estimatedSavingBytes={totalSuggestedSavingBytes}
            />

            <AssetBreakdownChart
              files={scannedFiles}
              targetSizeBytes={targetSize}
            />

            {/* 3. Sliding Target Regulator */}
            <TargetSizeSlider
              currentSizeBytes={totalAssetSize}
              initialTargetBytes={targetSize}
              onTargetChange={setTargetSize}
            />

            <CompressionControls
              settings={compressionSettings}
              recommended={recommendedCompressionSettings}
              onChange={setCompressionSettings}
            />

            {/* Warnings list returned from AI analyst */}
            {warnings.length > 0 && (
              <div className="bg-[#16191E] border border-red-500/20 p-5 rounded-lg space-y-3 shadow-md">
                <span className="text-[10px] uppercase font-bold text-red-400 tracking-widest block">⚠️ AI Safety Warnings Issued</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
                  {warnings.map((w, i) => (
                    <div key={i} className="flex items-start space-x-2.5 bg-[#0F1115] border border-[#2A2E37] px-3.5 py-2.5 rounded text-xs text-red-400">
                      <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <strong className="block text-gray-300 truncate">{w.path.split('/').pop()}</strong>
                        <p className="text-[11px] text-gray-500 mt-1 leading-normal">{w.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Asset Table of contents */}
            <AssetTable
              files={scannedFiles}
              recommendations={recommendations}
              compressionSettings={compressionSettings}
              currentSizeBytes={totalAssetSize}
              targetSizeBytes={targetSize}
              isAnalyzing={isAnalyzing}
              isOptimizing={isOptimizing}
              onRunAnalysis={handleRunAnalysis}
              onRunOptimization={handleRunOptimization}
            />

            {/* 5. Reporting outcomes detail */}
            <ReportPanel
              results={opResults}
              reportPath={reportPath}
              reportMarkdown={reportMarkdown}
              gitDiff={gitDiff}
              backupFilesList={backupFilesList}
              backupPath={backupPath}
              onOpenBackupFolder={handleOpenBackupFolder}
              onSaveReportLocal={handleSaveReportLocal}
            />
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-[#2A2E37] bg-[#16191E]/10 py-8 px-6 text-center text-[10px] text-gray-600 font-mono uppercase tracking-widest">
        <div>AI Asset Optimizer • High Precision Multi-format Asset Purifier</div>
      </footer>
    </div>
  );
}
