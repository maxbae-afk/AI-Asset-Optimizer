import React from 'react';

export default function Header() {
  return (
    <header className="h-16 flex items-center justify-between px-6 sm:px-8 bg-[#16191E] border-b border-[#2A2E37] shrink-0 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white tracking-tighter">
          AI
        </div>
        <div>
          <h1 id="app-title" className="text-sm sm:text-base md:text-lg font-semibold tracking-tight uppercase text-[#E0E0E0] flex items-center gap-2">
            AI Asset Optimizer 
            <span className="text-xs text-blue-400 opacity-80 font-mono">
              v1.0.4-MVP
            </span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4 sm:gap-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse bg-green-500"></div>
          <span className="text-[10px] sm:text-xs font-mono text-gray-400 uppercase tracking-widest hidden md:inline">
            Local Optimizer: Ready
          </span>
          <span className="text-[10px] sm:text-xs font-mono text-gray-400 uppercase tracking-widest md:hidden">
            Local
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-[#1F232B] border border-[#2A2E37] rounded text-xs font-mono">
          <span className="text-gray-500">ENV:</span>
          <span className="text-blue-400">PRISM</span>
        </div>
      </div>
    </header>
  );
}

