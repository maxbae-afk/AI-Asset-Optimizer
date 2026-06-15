import React from 'react';
import { AssetFile } from '../../shared/types';
import { formatBytes } from '../../shared/sizeFormat';

interface AssetBreakdownChartProps {
  files: AssetFile[];
  targetSizeBytes: number;
}

type CategoryId = 'image' | 'audio' | 'spine' | 'saved';

interface CategorySummary {
  id: CategoryId;
  label: string;
  color: string;
  beforeBytes: number;
  afterBytes: number;
}

const categories: Omit<CategorySummary, 'beforeBytes' | 'afterBytes'>[] = [
  { id: 'image', label: 'Images', color: '#38BDF8' },
  { id: 'audio', label: 'Audio', color: '#A78BFA' },
  { id: 'spine', label: 'Spine Locked', color: '#F59E0B' }
];

function describeCategory(file: AssetFile): CategoryId {
  if (file.type === 'audio') return 'audio';
  if (file.type === 'spine' || file.isSpineRelated) return 'spine';
  return 'image';
}

function buildSegments(summaries: CategorySummary[], key: 'beforeBytes' | 'afterBytes') {
  const total = summaries.reduce((sum, item) => sum + item[key], 0);
  let cursor = 0;

  return summaries
    .filter((item) => item[key] > 0 && total > 0)
    .map((item) => {
      const value = item[key];
      const dash = (value / total) * 100;
      const segment = {
        ...item,
        dash,
        offset: 25 - cursor
      };
      cursor += dash;
      return segment;
    });
}

function DonutChart({
  title,
  totalBytes,
  segments
}: {
  title: string;
  totalBytes: number;
  segments: ReturnType<typeof buildSegments>;
}) {
  return (
    <div className="bg-[#0F1115] border border-[#2A2E37] rounded-lg p-5 flex items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 42 42" className="h-32 w-32 -rotate-90">
          <circle
            cx="21"
            cy="21"
            r="15.915"
            fill="transparent"
            stroke="#1F232B"
            strokeWidth="5"
            className="transition-all duration-500 ease-out"
          />
          {segments.map((segment) => (
            <circle
              key={`${title}-${segment.id}`}
              cx="21"
              cy="21"
              r="15.915"
              fill="transparent"
              stroke={segment.color}
              strokeWidth="5"
              strokeDasharray={`${segment.dash} ${100 - segment.dash}`}
              strokeDashoffset={segment.offset}
              strokeLinecap="butt"
              className="transition-all duration-500 ease-out"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center transition-all duration-500 ease-out">
          <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500">{title}</span>
          <span className="text-sm font-mono font-bold text-white mt-1">{formatBytes(totalBytes)}</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {segments.length === 0 ? (
          <p className="text-xs text-gray-500">No assets found.</p>
        ) : (
          segments.map((segment) => (
            <div key={`${title}-legend-${segment.id}`} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: segment.color }} />
                <span className="text-gray-400 truncate">{segment.label}</span>
              </div>
              <span className="font-mono text-gray-300">{segment.dash.toFixed(1)}%</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function AssetBreakdownChart({
  files,
  targetSizeBytes
}: AssetBreakdownChartProps) {
  const summaries = React.useMemo<CategorySummary[]>(() => {
    const initial = new Map<CategoryId, CategorySummary>();
    categories.forEach((category) => {
      initial.set(category.id, {
        ...category,
        beforeBytes: 0,
        afterBytes: 0
      });
    });

    files.forEach((file) => {
      const category = describeCategory(file);
      const summary = initial.get(category);
      if (!summary) return;

      summary.beforeBytes += file.sizeBytes;
      summary.afterBytes += file.sizeBytes;
    });

    const values = Array.from(initial.values());
    const beforeTotal = values.reduce((sum, item) => sum + item.beforeBytes, 0);
    const targetAfterTotal = Math.max(0, Math.min(beforeTotal, targetSizeBytes || beforeTotal));
    const spineSummary = values.find((item) => item.id === 'spine');
    const spineBeforeBytes = spineSummary?.beforeBytes ?? 0;
    const optimizableBeforeTotal = values
      .filter((item) => item.id !== 'spine')
      .reduce((sum, item) => sum + item.beforeBytes, 0);

    // The target slider directly controls the AFTER donut. Spine is kept locked
    // as long as the target budget can contain it; other categories shrink around it.
    const spineAfterBytes = Math.min(spineBeforeBytes, targetAfterTotal);
    const optimizableAfterBudget = Math.max(0, targetAfterTotal - spineAfterBytes);
    const optimizableScale = optimizableBeforeTotal > 0
      ? Math.min(1, optimizableAfterBudget / optimizableBeforeTotal)
      : 0;

    for (const item of values) {
      if (item.id === 'spine') {
        item.afterBytes = spineAfterBytes;
      } else {
        item.afterBytes = Math.round(item.beforeBytes * optimizableScale);
      }
    }

    return values;
  }, [files, targetSizeBytes]);

  const beforeTotal = summaries.reduce((sum, item) => sum + item.beforeBytes, 0);
  const afterTotal = summaries.reduce((sum, item) => sum + item.afterBytes, 0);
  const savedBytes = Math.max(0, beforeTotal - afterTotal);
  const savedPercent = beforeTotal > 0 ? (savedBytes / beforeTotal) * 100 : 0;

  const beforeSegments = buildSegments(summaries, 'beforeBytes');
  const afterSegments = buildSegments([
    ...summaries,
    {
      id: 'saved',
      label: 'Reduced',
      color: '#EF4444',
      beforeBytes: 0,
      afterBytes: savedBytes
    }
  ], 'afterBytes');

  return (
    <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h3 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">
            Asset Composition & Estimated Reduction
          </h3>
          <p className="text-xs text-gray-400 mt-2">
            이미지, 음원, Spine 잠금 에셋을 분리해서 현재 용량과 예상 최적화 후 용량을 비교합니다.
          </p>
        </div>
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-3 text-right font-mono transition-all duration-500 ease-out">
          <span className="text-[10px] uppercase font-bold tracking-widest text-red-400 block">Estimated Saving</span>
          <span className="text-lg font-bold text-red-400">-{formatBytes(savedBytes)}</span>
          <span className="text-[10px] text-green-500/80 block mt-0.5">{savedPercent.toFixed(1)}% reduction</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_auto_1fr] gap-4 items-center">
        <DonutChart title="Before" totalBytes={beforeTotal} segments={beforeSegments} />
        <div className="hidden xl:flex items-center justify-center text-blue-400 font-mono font-bold text-xl px-2">
          →
        </div>
        <DonutChart title="After" totalBytes={afterTotal} segments={afterSegments} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {summaries.map((summary) => {
          const saved = Math.max(0, summary.beforeBytes - summary.afterBytes);
          return (
            <div key={summary.id} className="bg-[#0F1115] border border-[#2A2E37] rounded p-4 transition-all duration-500 ease-out">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: summary.color }} />
                  <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500">{summary.label}</span>
                </div>
                <span className="text-[10px] font-mono text-green-400">-{formatBytes(saved)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 font-mono text-xs transition-all duration-500 ease-out">
                <span className="text-gray-400">{formatBytes(summary.beforeBytes)}</span>
                <span className="text-blue-400">→</span>
                <span className="text-gray-200">{formatBytes(summary.afterBytes)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
