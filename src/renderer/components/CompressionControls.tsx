import React from 'react';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { CompressionSettings } from '../../shared/types';
import { RecommendedCompressionSettings } from '../../shared/optimizationProfiles';

interface CompressionControlsProps {
  settings: CompressionSettings;
  recommended: RecommendedCompressionSettings;
  onChange: (settings: CompressionSettings) => void;
}

const bitrateValues: CompressionSettings['audioBitrate'][] = ['96k', '128k', '160k'];

function RangeRow({
  label,
  value,
  recommendedValue,
  min,
  max,
  step,
  suffix,
  onChange
}: {
  label: string;
  value: number;
  recommendedValue?: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  const recommendedLeft = recommendedValue
    ? `${((recommendedValue - min) / (max - min)) * 100}%`
    : undefined;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500">{label}</span>
        <span className="text-xs font-mono text-blue-300">{value}{suffix}</span>
      </div>
      <div className="relative pt-2">
        {recommendedLeft && (
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
            style={{ left: recommendedLeft }}
            title={`AI recommended: ${recommendedValue}${suffix}`}
          >
            <span className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.9)]" />
          </div>
        )}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="w-full h-1.5 bg-[#0F1115] rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
      </div>
      {recommendedValue && (
        <div className="flex items-center gap-1.5 text-[10px] text-green-400 font-mono">
          <Sparkles className="h-3 w-3" />
          <span>AI 추천값: {recommendedValue}{suffix}</span>
        </div>
      )}
    </div>
  );
}

export default function CompressionControls({ settings, recommended, onChange }: CompressionControlsProps) {
  const bitrateIndex = bitrateValues.indexOf(settings.audioBitrate);
  const recommendedBitrateIndex = recommended.audioBitrate
    ? bitrateValues.indexOf(recommended.audioBitrate)
    : 1;

  return (
    <div className="bg-[#16191E] border border-[#2A2E37] rounded-lg p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center space-x-2">
          <SlidersHorizontal className="h-4 w-4 text-blue-400" />
          <h3 className="text-[10px] uppercase font-bold text-gray-500 tracking-widest block">Quality Compression Options</h3>
        </div>
        <div className="text-[10px] text-green-400 font-mono flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-green-400" />
          <span>초록색 점 = AI 추천값</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
        <label className="bg-[#0F1115] border border-[#2A2E37] rounded-lg p-4 flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.allowQualityCompression}
            onChange={(event) => onChange({ ...settings, allowQualityCompression: event.target.checked })}
            className="mt-0.5 h-4 w-4 accent-blue-500"
          />
          <span>
            <span className="block text-xs font-bold text-gray-200">품질 압축으로 줄이기</span>
            <span className="block text-[11px] text-gray-500 mt-1 leading-relaxed">
              JPG/WebP/PNG 품질과 압축률을 조정합니다. 해상도는 유지할 수 있습니다.
            </span>
          </span>
        </label>

        <label className="bg-[#0F1115] border border-[#2A2E37] rounded-lg p-4 flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.allowImageResize}
            onChange={(event) => onChange({ ...settings, allowImageResize: event.target.checked })}
            className="mt-0.5 h-4 w-4 accent-blue-500"
          />
          <span>
            <span className="block text-xs font-bold text-gray-200">이미지 사이즈 줄이기</span>
            <span className="block text-[11px] text-gray-500 mt-1 leading-relaxed">
              목표 용량이 낮을 때 해상도 자체를 줄입니다. 더 많이 줄지만 품질 영향이 큽니다.
            </span>
          </span>
        </label>
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 ${settings.allowQualityCompression ? '' : 'opacity-45'}`}>
        <RangeRow
          label="JPG Quality"
          value={settings.jpgQuality}
          recommendedValue={recommended.jpgQuality ?? 80}
          min={60}
          max={90}
          step={5}
          suffix=""
          onChange={(jpgQuality) => onChange({ ...settings, jpgQuality })}
        />
        <RangeRow
          label="PNG Quality"
          value={settings.pngQuality}
          recommendedValue={recommended.pngQuality ?? 85}
          min={60}
          max={95}
          step={5}
          suffix=""
          onChange={(pngQuality) => onChange({ ...settings, pngQuality })}
        />
        <RangeRow
          label="WebP Quality"
          value={settings.webpQuality}
          recommendedValue={recommended.webpQuality ?? 80}
          min={55}
          max={90}
          step={5}
          suffix=""
          onChange={(webpQuality) => onChange({ ...settings, webpQuality })}
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500">Audio Bitrate</span>
            <span className="text-xs font-mono text-purple-300">{settings.audioBitrate}</span>
          </div>
          <div className="relative pt-2">
            <div
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${(recommendedBitrateIndex / 2) * 100}%` }}
              title={`AI recommended: ${recommended.audioBitrate ?? '128k'}`}
            >
              <span className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.9)]" />
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={1}
              value={bitrateIndex}
              onChange={(event) => onChange({ ...settings, audioBitrate: bitrateValues[Number(event.target.value)] })}
              className="w-full h-1.5 bg-[#0F1115] rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-600 font-mono">
            <span>96k</span>
            <span>128k</span>
            <span>160k</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-green-400 font-mono">
            <Sparkles className="h-3 w-3" />
            <span>AI 추천값: {recommended.audioBitrate ?? '128k'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
