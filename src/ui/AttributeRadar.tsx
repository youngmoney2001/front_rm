import React, { useEffect, useRef } from 'react';
import { PlayerCardResponse } from '../api/client';
import { gsap } from 'gsap';

type RadarCategoryKey =
  | 'physical'
  | 'technical_offensive'
  | 'technical_defensive'
  | 'mental'
  | 'goalkeeper';

const RADAR_CATEGORIES: { key: RadarCategoryKey; label: string; color: string; icon: string }[] = [
  { key: 'physical', label: 'Physical', color: 'text-rose-400', icon: '💪' },
  { key: 'technical_offensive', label: 'Offensive', color: 'text-emerald-400', icon: '⚡' },
  { key: 'technical_defensive', label: 'Defensive', color: 'text-blue-400', icon: '🛡️' },
  { key: 'mental', label: 'Mental', color: 'text-purple-400', icon: '🧠' },
  { key: 'goalkeeper', label: 'GK', color: 'text-amber-400', icon: '🧤' }
];

function computeCategoryScore(values: Record<string, number> | undefined): number {
  if (!values) return 0;
  const nums = Object.values(values).filter((v) => typeof v === 'number');
  if (nums.length === 0) return 0;
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  return Math.min(1, Math.max(0, (avg - 1) / 19));
}

export const AttributeRadar: React.FC<{ player: PlayerCardResponse }> = ({ player }) => {
  const { attributes } = player;
  const radarRef = useRef<SVGSVGElement>(null);
  const polygonRef = useRef<SVGPolygonElement>(null);

  if (!attributes) return null;

  const scores = RADAR_CATEGORIES.map((cat) => computeCategoryScore(attributes[cat.key]));
  const size = 280;
  const radius = 100;
  const center = size / 2;
  const angleStep = (Math.PI * 2) / RADAR_CATEGORIES.length;

  const points = scores
    .map((score, i) => {
      const angle = -Math.PI / 2 + i * angleStep;
      const r = radius * score;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);
      return `${x},${y}`;
    })
    .join(' ');

  useEffect(() => {
    if (polygonRef.current) {
      gsap.fromTo(
        polygonRef.current,
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' }
      );
    }
  }, [player.playerId]);

  return (
    <div className="flex flex-col lg:flex-row items-center gap-8">
      <div className="relative">
        <svg
          ref={radarRef}
          width={size}
          height={size}
          className="drop-shadow-lg"
        >
          {/* Background gradient */}
          <defs>
            <radialGradient id="radarGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.1)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0.01)" />
            </radialGradient>
            <linearGradient id="polygonGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>

          {/* Background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="url(#radarGradient)"
          />

          {/* Grid circles */}
          {[0.25, 0.5, 0.75, 1].map((level, i) => (
            <g key={level}>
              <circle
                cx={center}
                cy={center}
                r={radius * level}
                fill="none"
                stroke="rgba(148, 163, 184, 0.15)"
                strokeWidth="0.5"
              />
              <text
                x={center + radius * level + 8}
                y={center}
                className="text-[10px] fill-slate-500 font-mono"
              >
                {Math.round(level * 100)}
              </text>
            </g>
          ))}

          {/* Axes */}
          {RADAR_CATEGORIES.map((_, i) => {
            const angle = -Math.PI / 2 + i * angleStep;
            const x = center + radius * Math.cos(angle);
            const y = center + radius * Math.sin(angle);
            return (
              <line
                key={i}
                x1={center}
                y1={center}
                x2={x}
                y2={y}
                stroke="rgba(148, 163, 184, 0.2)"
                strokeWidth="0.5"
              />
            );
          })}

          {/* Data polygon */}
          <polygon
            ref={polygonRef}
            points={points}
            fill="rgba(56, 189, 248, 0.2)"
            stroke="url(#polygonGradient)"
            strokeWidth="2"
            className="drop-shadow-md"
          />

          {/* Data points */}
          {scores.map((score, i) => {
            const angle = -Math.PI / 2 + i * angleStep;
            const r = radius * score;
            const x = center + r * Math.cos(angle);
            const y = center + r * Math.sin(angle);
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r="4"
                  className="fill-white drop-shadow-md"
                />
                <circle
                  cx={x}
                  cy={y}
                  r="6"
                  className="fill-cyan-400/30 animate-pulse"
                />
              </g>
            );
          })}
        </svg>

        {/* Center overall */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
          <div className="text-2xl font-bold text-white bg-slate-900/80 rounded-full w-16 h-16 flex items-center justify-center backdrop-blur-sm border border-slate-700">
            {player.overall}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="space-y-4 min-w-[200px]">
        {RADAR_CATEGORIES.map((cat, i) => {
          const score = scores[i];
          const percentage = Math.round(score * 100);
          return (
            <div
              key={cat.key}
              className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800/80 transition-colors group"
              onMouseEnter={() => {
                if (polygonRef.current) {
                  gsap.to(polygonRef.current, {
                    fill: `rgba(56, 189, 248, ${0.3 + score * 0.2})`,
                    duration: 0.3
                  });
                }
              }}
              onMouseLeave={() => {
                if (polygonRef.current) {
                  gsap.to(polygonRef.current, {
                    fill: 'rgba(56, 189, 248, 0.2)',
                    duration: 0.3
                  });
                }
              }}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{cat.icon}</span>
                <div>
                  <div className={`font-medium ${cat.color}`}>{cat.label}</div>
                  <div className="text-xs text-slate-400">Average: {percentage}%</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${cat.color.replace('text', 'bg')}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-white w-8 text-right">
                  {percentage}
                </span>
              </div>
            </div>
          );
        })}
        
        {/* Overall rating */}
        <div className="pt-4 mt-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Overall Rating</span>
            <div className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              {player.overall}
            </div>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Based on weighted attribute averages
          </div>
        </div>
      </div>
    </div>
  );
};