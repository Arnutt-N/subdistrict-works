'use client';

import { useId, type KeyboardEvent } from 'react';
import type { DailyTrendPoint } from './admin-dashboard-types';
import { axisTicks, labelIndices } from './chart-geometry';
import { useElementWidth } from './use-element-width';

const HEIGHT = 240;
const FALLBACK_WIDTH = 680;
const PAD = { left: 36, right: 24, top: 16, bottom: 32 };
const BASELINE_Y = HEIGHT - PAD.bottom;
/** ระยะต่ำสุดต่อป้ายวันที่หนึ่งอัน (พิกเซล) กันป้ายชนกัน */
const LABEL_SPACING = 72;

interface TrendPlotProps {
  points: DailyTrendPoint[];
  activeIndex: number;
  onActiveChange: (index: number) => void;
  label: string;
}

function linePath(xs: number[], ys: number[]): string {
  return xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${ys[i]!.toFixed(1)}`).join(' ');
}

/**
 * กราฟเส้นรับเข้า/ปิดสำเร็จรายวัน วาดเต็มความกว้างของกรอบ
 *
 * § รับโฟกัสครั้งเดียวทั้งกราฟแล้วเลื่อนวันด้วยลูกศร — เดิมแต่ละวันเป็นปุ่มของตัวเอง
 * ต้องกด Tab ถึง 90 ครั้งกว่าจะผ่านกราฟ และเป็นปุ่มซ้อนใน role="img" ที่โปรแกรมอ่านจอมองไม่เห็น
 */
export function TrendPlot({ points, activeIndex, onActiveChange, label }: TrendPlotProps) {
  const gradientId = useId();
  const [frameRef, width] = useElementWidth<HTMLDivElement>(FALLBACK_WIDTH);

  const plotWidth = Math.max(1, width - PAD.left - PAD.right);
  const ticks = axisTicks(Math.max(...points.map((p) => Math.max(p.received, p.closed))));
  const top = ticks.at(-1)!;
  const stepX = plotWidth / Math.max(points.length - 1, 1);

  const toY = (value: number) => BASELINE_Y - (value / top) * (BASELINE_Y - PAD.top);
  const xs = points.map((_, i) => PAD.left + i * stepX);
  const receivedPath = linePath(xs, points.map((p) => toY(p.received)));
  const closedPath = linePath(xs, points.map((p) => toY(p.closed)));
  const areaPath = `${receivedPath} L ${xs.at(-1)!.toFixed(1)} ${BASELINE_Y} L ${PAD.left} ${BASELINE_Y} Z`;

  const active = points[activeIndex];
  const activeX = xs[activeIndex];

  function handleKeyDown(event: KeyboardEvent) {
    const last = points.length - 1;
    const target = { ArrowLeft: activeIndex - 1, ArrowRight: activeIndex + 1, Home: 0, End: last }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onActiveChange(Math.min(last, Math.max(0, target)));
  }

  return (
    <div
      ref={frameRef}
      role="group"
      tabIndex={0}
      aria-label={`${label} กดลูกศรซ้ายขวาเพื่อดูทีละวัน`}
      onKeyDown={handleKeyDown}
      className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
    >
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} className="block h-60 w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={toY(tick)}
              y2={toY(tick)}
              className="stroke-border/70"
              strokeDasharray="4 4"
            />
            <text x={PAD.left - 8} y={toY(tick) + 4} textAnchor="end" className="fill-muted text-xs tabular-nums">
              {tick}
            </text>
          </g>
        ))}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={receivedPath}
          fill="none"
          className="stroke-accent-strong"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={closedPath}
          fill="none"
          className="stroke-success"
          strokeWidth={2}
          strokeDasharray="5 3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {labelIndices(points.length, Math.floor(plotWidth / LABEL_SPACING) + 1).map((i) => (
          <text
            key={points[i]!.date}
            x={xs[i]}
            y={HEIGHT - 10}
            textAnchor="middle"
            className="fill-muted text-xs tabular-nums"
          >
            {points[i]!.label}
          </text>
        ))}

        {active && activeX !== undefined && (
          <g>
            <line
              x1={activeX}
              x2={activeX}
              y1={PAD.top}
              y2={BASELINE_Y}
              className="stroke-accent-strong"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
            <circle
              cx={activeX}
              cy={toY(active.received)}
              r={5}
              className="fill-surface stroke-accent-strong"
              strokeWidth={2.5}
            />
            <circle cx={activeX} cy={toY(active.closed)} r={4.5} className="fill-surface stroke-success" strokeWidth={2} />
          </g>
        )}

        {/* พื้นที่รับเมาส์/นิ้ว วันละแถบ กว้างเต็มช่อง จึงไม่ต้องเล็งให้ตรงจุด */}
        {points.map((point, i) => (
          <rect
            key={point.date}
            x={xs[i]! - stepX / 2}
            y={0}
            width={stepX}
            height={HEIGHT}
            fill="transparent"
            onMouseEnter={() => onActiveChange(i)}
          />
        ))}
      </svg>
    </div>
  );
}
