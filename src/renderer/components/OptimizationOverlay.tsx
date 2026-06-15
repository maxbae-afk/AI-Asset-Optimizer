import React from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';

interface OptimizationOverlayProps {
  isVisible: boolean;
}

export default function OptimizationOverlay({ isVisible }: OptimizationOverlayProps) {
  if (!isVisible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16191E] border border-[#2A2E37] rounded-xl shadow-2xl overflow-hidden">
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-600/15 border border-blue-500/25 flex items-center justify-center">
              <Loader2 className="h-6 w-6 text-blue-400 animate-spin" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Optimizing Assets</h2>
              <p className="text-xs text-gray-400 mt-1">이미지와 사운드를 백업한 뒤 압축하는 중입니다.</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-2 w-full bg-[#0F1115] border border-[#2A2E37] rounded-full overflow-hidden">
              <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-blue-500 via-green-400 to-blue-500 animate-[asset-progress_1.2s_ease-in-out_infinite]" />
            </div>
            <div className="flex items-center gap-2 text-[11px] text-gray-500 font-mono">
              <ShieldCheck className="h-3.5 w-3.5 text-green-400" />
              <span>원본 백업은 assets 폴더 밖에 보존됩니다. 완료될 때까지 창을 닫지 마세요.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
