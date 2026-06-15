import React, { useState, useEffect } from 'react';
import { formatBytes } from '../../shared/sizeFormat';
import { Target, AlertTriangle } from 'lucide-react';

interface TargetSizeSliderProps {
  currentSizeBytes: number;
  initialTargetBytes: number;
  onTargetChange: (targetBytes: number) => void;
}

export default function TargetSizeSlider({ currentSizeBytes, initialTargetBytes, onTargetChange }: TargetSizeSliderProps) {
  const [ratio, setRatio] = useState(80); // Default 80% of currentSize

  useEffect(() => {
    // If files are scanned, recalibrate
    if (currentSizeBytes > 0) {
      const calculatedRatio = Math.round((initialTargetBytes / currentSizeBytes) * 100);
      setRatio(Math.max(30, Math.min(95, calculatedRatio)));
    }
  }, [currentSizeBytes, initialTargetBytes]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newRatio = parseInt(e.target.value);
    setRatio(newRatio);
    const targetBytes = Math.round(currentSizeBytes * (newRatio / 100));
    onTargetChange(targetBytes);
  };

  const targetBytesCalculated = Math.round(currentSizeBytes * (ratio / 100));
  const isSuspiciouslyLow = ratio < 45;

  return (
    <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <Target className="h-4 w-4 text-blue-400" />
          <h3 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Compression Target Size Limit</h3>
        </div>
        <div className="flex items-center space-x-2 bg-[#0F1115] border border-[#2A2E37] px-3 py-1.5 rounded text-xs">
          <span className="text-gray-500">Target Size:</span>
          <strong className="text-blue-400 font-mono text-sm">{formatBytes(targetBytesCalculated)}</strong>
          <span className="text-gray-600">|</span>
          <strong className="text-gray-300 font-mono text-sm">{ratio}%</strong>
        </div>
      </div>

      <div className="space-y-3">
        <input
          id="target-size-range-slider"
          type="range"
          min="30"
          max="95"
          step="5"
          value={ratio}
          onChange={handleSliderChange}
          disabled={currentSizeBytes === 0}
          className="w-full h-1.5 bg-[#0F1115] rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-30 disabled:cursor-not-allowed"
        />

        <div className="flex justify-between text-[10px] text-gray-600 font-mono px-0.5">
          <span>30% (Aggressive)</span>
          <span>50% (Recommended)</span>
          <span>75% (Safe Quality)</span>
          <span>95% (Safe)</span>
        </div>

        {isSuspiciouslyLow && (
          <div className="flex items-start space-x-2.5 bg-amber-500/10 border border-amber-500/20 p-3 rounded text-xs text-amber-400 mt-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="leading-normal">
              <strong>Warning:</strong> A target size reduction below 45% represents aggressive asset compression. High risk recommendations (such as severe image downsampling or extreme audio bitrate degradation) might be required to meet this constraint.
            </p>
          </div>
        )}
      </div>
    </div>

  );
}
