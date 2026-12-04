'use client';

import type { DailySnapshotDto } from '@/contracts';
import { BarChart3, Calendar, CheckCircle2, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';

interface AggregatedDay {
  date: string;
  shortDate: string;
  created: number;
  completed: number;
  rate: number;
}

/**
 * Production-grade 14-Day Velocity & Throughput Chart (Linear/Jira Insights style).
 * Replaces the legacy 3D WebGL bars with crisp SVG bars, Y-axis scale, hover breakdown, and totals.
 */
export function AnalyticsLandscape3D({ snapshots }: { snapshots: DailySnapshotDto[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showTrend, setShowTrend] = useState(true);

  const days = useMemo<AggregatedDay[]>(() => {
    const map = new Map<string, { created: number; completed: number }>();
    for (const s of snapshots) {
      const existing = map.get(s.snapshotDate) ?? { created: 0, completed: 0 };
      existing.created += s.tasksCreated;
      existing.completed += s.tasksCompleted;
      map.set(s.snapshotDate, existing);
    }

    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, val]) => {
        const parsed = new Date(`${date}T00:00:00`);
        const shortDate = Number.isNaN(parsed.getTime())
          ? date.slice(5)
          : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const rate = val.created > 0 ? Math.round((val.completed / val.created) * 100) : val.completed > 0 ? 100 : 0;
        return {
          date,
          shortDate,
          created: val.created,
          completed: val.completed,
          rate,
        };
      });
  }, [snapshots]);

  const totals = useMemo(() => {
    const created = days.reduce((s, d) => s + d.created, 0);
    const completed = days.reduce((s, d) => s + d.completed, 0);
    const avgRate = created > 0 ? Math.round((completed / created) * 100) : 0;
    return { created, completed, avgRate };
  }, [days]);

  const chartConfig = useMemo(() => {
    const rawMax = Math.max(1, ...days.flatMap((d) => [d.created, d.completed]));
    // Round max nicely to multiple of 4 for crisp 4-row gridlines
    const yMax = Math.max(4, Math.ceil(rawMax / 4) * 4);
    const ticks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];
    return { yMax, ticks };
  }, [days]);

  // SVG dimensions
  const svgW = 760;
  const svgH = 230;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const activeDay = hoveredIdx !== null ? days[hoveredIdx] ?? null : null;

  // Compute trendline points for Completed tasks
  const trendPath = useMemo(() => {
    if (days.length < 2) return '';
    const slotW = plotW / days.length;
    return days
      .map((d, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const cy = padT + plotH - (d.completed / chartConfig.yMax) * plotH;
        return `${i === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
      })
      .join(' ');
  }, [days, plotW, plotH, chartConfig.yMax]);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-card overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--brand-muted)] border border-[var(--brand-border)] text-brand-400">
            <BarChart3 className="h-3.5 w-3.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)] tracking-tight">
              14-Day Velocity & Throughput
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Daily tasks created vs. completed across active sprint window
            </p>
          </div>
        </div>

        {/* Summary Metrics & Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-4 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5">
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-sm bg-brand-400/70" />
              <span>Created:</span>
              <strong className="font-mono text-[var(--text-primary)] tabular-nums">{totals.created}</strong>
            </span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-sm bg-emerald-500" />
              <span>Completed:</span>
              <strong className="font-mono text-emerald-400 tabular-nums">{totals.completed}</strong>
            </span>
            <span className="hidden sm:flex items-center gap-1 text-[var(--text-secondary)] border-l border-[var(--border)] pl-3">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <strong className="font-mono text-[var(--text-primary)] tabular-nums">{totals.avgRate}%</strong>
              <span className="text-[var(--text-muted)]">rate</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTrend((s) => !s)}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
              showTrend
                ? 'border-[var(--brand-border)] bg-[var(--brand-muted)] text-brand-400'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Trend</span>
          </button>
        </div>
      </div>

      {/* Chart Area */}
      <div className="p-4 sm:p-5">
        {days.length === 0 ? (
          <div className="flex h-[220px] flex-col items-center justify-center rounded-md border border-dashed border-[var(--border)] bg-[var(--bg-elevated)]/40 text-center">
            <Calendar className="mb-2 h-7 w-7 text-[var(--text-muted)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">No velocity snapshots yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Daily velocity bars populate automatically as tasks are created and completed.
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Hover / Selected Readout Bar */}
            <div className="mb-3 flex min-h-[28px] items-center justify-between text-xs">
              {activeDay ? (
                <div className="flex flex-wrap items-center gap-3 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1">
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {activeDay.date}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Created: <strong className="font-mono text-brand-400">{activeDay.created}</strong>
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Completed: <strong className="font-mono text-emerald-400">{activeDay.completed}</strong>
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Completion:{' '}
                    <strong
                      className={`font-mono ${
                        activeDay.rate >= 70
                          ? 'text-emerald-400'
                          : activeDay.rate >= 40
                            ? 'text-amber-400'
                            : 'text-red-400'
                      }`}
                    >
                      {activeDay.rate}%
                    </strong>
                  </span>
                </div>
              ) : (
                <span className="text-[var(--text-muted)]">
                  Hover over any day column to inspect created vs. completed throughput
                </span>
              )}
            </div>

            {/* Responsive SVG Bar Chart */}
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full min-w-[520px] h-auto select-none"
                role="img"
                aria-label="14-Day Velocity Chart"
              >
                {/* Horizontal gridlines & Y ticks */}
                {chartConfig.ticks.map((tick) => {
                  const y = padT + plotH - (tick / chartConfig.yMax) * plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="var(--border)"
                        strokeDasharray={tick === 0 ? undefined : '3 3'}
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="var(--text-muted)"
                        fontSize="10"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        {Math.round(tick)}
                      </text>
                    </g>
                  );
                })}

                {/* Bars per day */}
                {days.map((day, idx) => {
                  const slotW = plotW / days.length;
                  const groupCenter = padL + idx * slotW + slotW / 2;
                  const barW = Math.min(16, Math.max(8, slotW * 0.28));
                  const gap = 3;

                  const createdH = (day.created / chartConfig.yMax) * plotH;
                  const completedH = (day.completed / chartConfig.yMax) * plotH;
                  const isHovered = hoveredIdx === idx;

                  return (
                    <g
                      key={day.date}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      {/* Hover column backdrop */}
                      <rect
                        x={padL + idx * slotW + 2}
                        y={padT}
                        width={Math.max(4, slotW - 4)}
                        height={plotH}
                        rx={4}
                        fill={isHovered ? 'var(--bg-hover)' : 'transparent'}
                        opacity={0.7}
                      />

                      {/* Created bar */}
                      <rect
                        x={groupCenter - barW - gap / 2}
                        y={padT + plotH - Math.max(createdH, day.created > 0 ? 3 : 0)}
                        width={barW}
                        height={Math.max(createdH, day.created > 0 ? 3 : 0)}
                        rx={3}
                        fill="#5b6cf6"
                        opacity={isHovered ? 0.95 : 0.72}
                      />

                      {/* Completed bar */}
                      <rect
                        x={groupCenter + gap / 2}
                        y={padT + plotH - Math.max(completedH, day.completed > 0 ? 3 : 0)}
                        width={barW}
                        height={Math.max(completedH, day.completed > 0 ? 3 : 0)}
                        rx={3}
                        fill="#3fb950"
                        opacity={isHovered ? 1 : 0.88}
                      />

                      {/* X-axis label (show all if <=10, else every 2nd or hovered) */}
                      {(days.length <= 10 || idx % 2 === 0 || isHovered) && (
                        <text
                          x={groupCenter}
                          y={svgH - 8}
                          textAnchor="middle"
                          fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
                          fontSize="10"
                          fontWeight={isHovered ? '600' : '400'}
                        >
                          {day.shortDate}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Completion Trendline */}
                {showTrend && trendPath && (
                  <g className="pointer-events-none">
                    <path
                      d={trendPath}
                      fill="none"
                      stroke="#3fb950"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.85}
                    />
                    {days.map((day, idx) => {
                      const slotW = plotW / days.length;
                      const cx = padL + idx * slotW + slotW / 2;
                      const cy = padT + plotH - (day.completed / chartConfig.yMax) * plotH;
                      return (
                        <circle
                          key={`pt-${day.date}`}
                          cx={cx}
                          cy={cy}
                          r={hoveredIdx === idx ? 4 : 2.5}
                          fill="var(--bg-surface)"
                          stroke="#3fb950"
                          strokeWidth={2}
                        />
                      );
                    })}
                  </g>
                )}
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AnalyticsLandscape3D;
