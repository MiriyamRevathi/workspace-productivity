import React from 'react';
import { useAnalyticsWorker } from './useAnalyticsWorker';
import { formatMinutesHuman } from '../utils/dates';

export function AnalyticsWorkspace() {
  const report = useAnalyticsWorker();

  const maxDailyMins = Math.max(60, ...report.weeklySeries.map((d) => d.trackedMinutes));
  const maxTrendHours = Math.max(2, ...report.monthlyTrends.map((w) => w.trackedHours));

  // SVG Donut math for project time distribution
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let runningOffset = 0;

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
      {/* Top Derived KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="ws-card p-5">
          <p className="text-xs text-[var(--ws-text-secondary)]">Tasks Completed</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--ws-text)]">
            {report.tasksCompleted}
          </p>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
            {report.completionRatePercent}% of {report.tasksTotal} active
          </p>
        </div>

        <div className="ws-card p-5">
          <p className="text-xs text-[var(--ws-text-secondary)]">Tasks Overdue</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--ws-error-text)]">
            {report.tasksOverdue}
          </p>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
            {report.tasksInProgress} currently in progress
          </p>
        </div>

        <div className="ws-card p-5">
          <p className="text-xs text-[var(--ws-text-secondary)]">Total Focus Time</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#6D4CC3] dark:text-[#D1C1FF]">
            {formatMinutesHuman(report.totalFocusMinutes)}
          </p>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
            {formatMinutesHuman(report.todayFocusMinutes)} logged today
          </p>
        </div>

        <div className="ws-card p-5">
          <p className="text-xs text-[var(--ws-text-secondary)]">Habit Completion</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--ws-success-text)]">
            {report.avgHabitCompletionRate}%
          </p>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">30-day average rate</p>
        </div>

        <div className="ws-card p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-[var(--ws-text-secondary)]">Avg Goal Progress</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[var(--ws-text)]">
            {report.avgGoalProgress}%
          </p>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">Milestones & projects</p>
        </div>
      </section>

      {/* Weekly Productivity & Project Time Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ws-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                Weekly Productivity Output
              </h3>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Tracked time vs. focus sessions over the past 7 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--ws-text-secondary)]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#6D4CC3]" /> Tracked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#E58C9C]" /> Focus
              </span>
            </div>
          </div>

          <svg viewBox="0 0 560 210" className="h-56 w-full" role="img" aria-label="Weekly productivity chart">
            {[0, 0.5, 1].map((step) => {
              const y = 175 - step * 145;
              return (
                <g key={step}>
                  <line
                    x1="36"
                    y1={y}
                    x2="548"
                    y2={y}
                    stroke="var(--ws-border)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x="30"
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--ws-text-secondary)"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {Math.round(maxDailyMins * step)}m
                  </text>
                </g>
              );
            })}

            {report.weeklySeries.map((pt, idx) => {
              const xBase = 54 + idx * 70;
              const hTracked = Math.max(4, (pt.trackedMinutes / maxDailyMins) * 145);
              const hFocus = Math.max(2, (pt.focusMinutes / maxDailyMins) * 145);
              return (
                <g key={pt.dateKey}>
                  <rect
                    x={xBase}
                    y={175 - hTracked}
                    width="20"
                    height={hTracked}
                    rx="5"
                    fill="#6D4CC3"
                  />
                  <rect
                    x={xBase + 24}
                    y={175 - hFocus}
                    width="20"
                    height={hFocus}
                    rx="5"
                    fill="#E58C9C"
                  />
                  <text
                    x={xBase + 22}
                    y="196"
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--ws-text-secondary)"
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="ws-card p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
            Time Spent per Project
          </h3>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Total logged: {formatMinutesHuman(report.totalTrackedMinutes)}
          </p>

          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <svg viewBox="0 0 150 150" className="h-36 w-36 shrink-0 -rotate-90">
              <circle
                cx="75"
                cy="75"
                r={donutRadius}
                fill="none"
                stroke="var(--ws-surface-soft)"
                strokeWidth="18"
              />
              {report.projectTimeDistribution.map((item) => {
                const segLength = (item.percent / 100) * donutCircumference;
                const dashArray = `${segLength} ${donutCircumference - segLength}`;
                const dashOffset = -runningOffset;
                runningOffset += segLength;
                return (
                  <circle
                    key={item.projectName}
                    cx="75"
                    cy="75"
                    r={donutRadius}
                    fill="none"
                    stroke={item.color}
                    strokeWidth="18"
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
            </svg>

