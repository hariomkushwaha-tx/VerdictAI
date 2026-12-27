import React from 'react';
import { DimensionScores } from '../types/verdict';

interface DecisionRadarProps {
  primaryScores: DimensionScores;
  primaryLabel?: string;
  secondaryScores?: DimensionScores;
  secondaryLabel?: string;
}

export const DecisionRadar: React.FC<DecisionRadarProps> = ({
  primaryScores,
  primaryLabel = 'Current',
  secondaryScores,
  secondaryLabel = 'Comparison',
}) => {
  const width = 300;
  const height = 248;
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = 66;

  // 4 orthogonal axes: Top (Clarity), Right (Feasibility), Bottom (Impact), Left (Risk Control = 100 - risk)
  const axes = [
    { key: 'clarity', label: 'Clarity', angle: -Math.PI / 2 },
    { key: 'feasibility', label: 'Feasibility', angle: 0 },
    { key: 'impact', label: 'Impact', angle: Math.PI / 2 },
    { key: 'safety', label: 'Safety', angle: Math.PI },
  ] as const;

  const toValues = (scores: DimensionScores) => [
    scores.clarity,
    scores.feasibility,
    scores.impact,
    Math.max(0, 100 - scores.risk),
  ];

  const buildPolygonPoints = (values: number[]) =>
    values
      .map((val, idx) => {
        const radius = (Math.max(8, Math.min(100, val)) / 100) * maxRadius;
        const x = centerX + Math.cos(axes[idx].angle) * radius;
        const y = centerY + Math.sin(axes[idx].angle) * radius;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const primaryValues = toValues(primaryScores);
  const primaryPolygon = buildPolygonPoints(primaryValues);
  const secondaryValues = secondaryScores ? toValues(secondaryScores) : null;
  const secondaryPolygon = secondaryValues ? buildPolygonPoints(secondaryValues) : null;

  const rings = [25, 50, 75, 100];

  return (
    <div className="flex flex-col items-center w-full max-w-[300px]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Four-axis decision footprint chart showing Clarity, Feasibility, Impact, and Risk Safety"
      >
        {/* Concentric diamond rings */}
        {rings.map((ring) => {
          const r = (ring / 100) * maxRadius;
          const pts = axes
            .map((ax) => `${(centerX + Math.cos(ax.angle) * r).toFixed(1)},${(centerY + Math.sin(ax.angle) * r).toFixed(1)}`)
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis crosshairs */}
        {axes.map((ax) => (
          <line
            key={ax.key}
            x1={centerX}
            y1={centerY}
            x2={centerX + Math.cos(ax.angle) * maxRadius}
            y2={centerY + Math.sin(ax.angle) * maxRadius}
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth="1"
          />
        ))}

        {/* Secondary comparison polygon (if comparing) */}
        {secondaryPolygon && (
          <polygon
            points={secondaryPolygon}
            className="fill-amber-500/15 stroke-amber-500 dark:stroke-amber-400"
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />
        )}

        {/* Primary polygon */}
        <polygon
          points={primaryPolygon}
          className="fill-indigo-500/20 stroke-indigo-600 dark:fill-indigo-400/20 dark:stroke-indigo-400"
          strokeWidth="2"
        />

        {/* Vertex dots */}
        {primaryValues.map((val, idx) => {
          const radius = (Math.max(8, Math.min(100, val)) / 100) * maxRadius;
          const x = centerX + Math.cos(axes[idx].angle) * radius;
          const y = centerY + Math.sin(axes[idx].angle) * radius;
          return (
            <circle
              key={axes[idx].key}
              cx={x}
              cy={y}
              r="3.2"
              className="fill-indigo-600 dark:fill-indigo-400 stroke-white dark:stroke-[#111827]"
              strokeWidth="1.5"
            />
          );
        })}

        {/* Axis labels with tabular numerals */}
        {axes.map((ax, idx) => {
          const labelOffset = maxRadius + 16;
          const x = centerX + Math.cos(ax.angle) * labelOffset;
          const y = centerY + Math.sin(ax.angle) * labelOffset;
          const textAnchor =
            ax.angle === 0 ? 'start' : ax.angle === Math.PI ? 'end' : 'middle';
          const dy = ax.angle === -Math.PI / 2 ? -14 : ax.angle === Math.PI / 2 ? 6 : 0;

          return (
            <g key={`label-${ax.key}`}>
              <text
                x={x}
                y={y + dy}
                textAnchor={textAnchor}
                className="fill-slate-600 dark:fill-slate-300 text-[10.5px] font-medium"
              >
                {ax.label}
              </text>
              <text
                x={x}
                y={y + dy + 12}
                textAnchor={textAnchor}
                className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-mono font-semibold"
              >
                {primaryValues[idx]}
              </text>
            </g>
          );
        })}
      </svg>

      {secondaryScores && (
        <div className="mt-2 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-indigo-600 dark:bg-indigo-400 inline-block" />
            <span className="truncate max-w-[110px]">{primaryLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" />
            <span className="truncate max-w-[110px]">{secondaryLabel}</span>
          </span>
        </div>
      )}
    </div>
  );
};
