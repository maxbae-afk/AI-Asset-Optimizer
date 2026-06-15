import React from 'react';
import { formatBytes } from '../../shared/sizeFormat';
import { Database, TrendingDown, Target, Zap } from 'lucide-react';

interface SizeSummaryProps {
  currentSizeBytes: number;
  targetSizeBytes: number;
  estimatedSavingBytes: number;
}

export default function SizeSummary({ currentSizeBytes, targetSizeBytes, estimatedSavingBytes }: SizeSummaryProps) {
  const reductionNeeded = Math.max(0, currentSizeBytes - targetSizeBytes);
  const remainingTargetDistance = Math.max(0, reductionNeeded - estimatedSavingBytes);
  const isGoalAddressed = estimatedSavingBytes >= reductionNeeded;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Current Size */}
      <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-5 flex items-center space-x-4 shadow-sm">
        <div className="bg-[#0F1115] p-3 rounded border border-[#2A2E37] text-gray-400">
          <Database className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Current Total</span>
          <h3 className="text-lg font-mono font-bold text-[#E0E0E0] mt-1">{formatBytes(currentSizeBytes)}</h3>
          <span className="text-[10px] text-gray-500 font-mono italic block mt-0.5">Scanned Assets</span>
        </div>
      </div>

      {/* 2. Target Goal */}
      <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-5 flex items-center space-x-4 shadow-sm">
        <div className="bg-[#0F1115] p-3 rounded border border-[#2A2E37] text-blue-400">
          <Target className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Target Size</span>
          <h3 className="text-lg font-mono font-bold text-blue-400 mt-1">{formatBytes(targetSizeBytes)}</h3>
          <span className="text-[10px] text-gray-500 font-mono italic block mt-0.5">Adjust base target</span>
        </div>
      </div>

      {/* 3. Necessary Compression Reduction size */}
      <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-5 flex items-center space-x-4 shadow-sm">
        <div className="bg-[#0F1115] p-3 rounded border border-[#2A2E37] text-orange-400">
          <TrendingDown className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Reduction Needed</span>
          <h3 className="text-lg font-mono font-bold text-orange-400 mt-1">{formatBytes(reductionNeeded)}</h3>
          <span className="text-[10px] text-gray-500 font-mono block mt-0.5">
            {reductionNeeded > 0 ? `${((reductionNeeded / currentSizeBytes) * 100).toFixed(1)}% required` : 'Goal achieved'}
          </span>
        </div>
      </div>

      {/* 4. Estimated AI reduction savings */}
      <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-5 flex items-center space-x-4 shadow-sm">
        <div className={`p-3 rounded border ${isGoalAddressed ? 'bg-[#0F1115] border-[#2A2E37] text-green-400' : 'bg-[#0F1115] border-[#2A2E37] text-yellow-400'}`}>
          <Zap className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Est. AI Savings</span>
          <h3 className={`text-lg font-mono font-bold mt-1 ${isGoalAddressed ? 'text-green-400' : 'text-yellow-400'}`}>
            {formatBytes(estimatedSavingBytes)}
          </h3>
          <span className={`text-[10px] font-semibold block mt-0.5 ${isGoalAddressed ? 'text-green-500/80' : 'text-yellow-500/80'}`}>
            {isGoalAddressed ? '🎯 Target reachable' : `Gap: ${formatBytes(remainingTargetDistance)}`}
          </span>
        </div>
      </div>
    </div>

  );
}
