"use client";

import { useEffect, useState } from "react";

type AnalyticsData = {
  todayViews: number;
  todayUniques: number;
  totalViews: number;
  trafficByDay: { date: string; views: number; uniques: number }[];
  topPages: { path: string; views: number; totalDuration: number; avgDuration: number }[];
  devices: { mobile: number; tablet: number; desktop: number };
  days: number;
};

function formatDuration(ms: number): string {
  if (ms <= 0) return "---";
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return sec > 0 ? `${min}m ${sec}s` : `${min}m`;
}

function formatDate(dateStr: string, short?: boolean): string {
  const d = new Date(dateStr + "T00:00:00");
  if (short) return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const tileStyle: React.CSSProperties = {
  padding: "14px 16px",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  color: "rgba(255,255,255,0.4)",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  marginTop: 4,
};

export default function AnalyticsChart() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState(false);
  const [range, setRange] = useState(30);
  const [topPagesOpen, setTopPagesOpen] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch(`/api/admin/analytics?days=${range}`);
        if (!res.ok) throw new Error();
        setData(await res.json());
        setError(false);
      } catch {
        setError(true);
      }
    }
    fetchData();
  }, [range]);

  if (error) {
    return (
      <div style={{ ...tileStyle, color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
        Unable to load analytics data. Make sure the pageviews table exists.
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ ...tileStyle, color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
        Loading analytics...
      </div>
    );
  }

  const maxViews = Math.max(...data.trafficByDay.map(d => d.views), 1);
  const days = data.trafficByDay;

  // Y-axis ticks
  const yTicks: number[] = [];
  if (maxViews <= 4) {
    for (let i = 0; i <= maxViews; i++) yTicks.push(i);
  } else {
    const step = Math.ceil(maxViews / 4);
    for (let i = 0; i <= maxViews; i += step) yTicks.push(i);
    if (yTicks[yTicks.length - 1] < maxViews) yTicks.push(maxViews);
  }

  const labelInterval = Math.max(1, Math.floor(days.length / 6));
  const chartLeft = 40, chartRight = 10, chartTop = 5, chartBottom = 20;
  const svgWidth = 600, svgHeight = 160;
  const plotWidth = svgWidth - chartLeft - chartRight;
  const plotHeight = svgHeight - chartTop - chartBottom;
  const barWidth = Math.max(3, Math.min(12, Math.floor(plotWidth / Math.max(days.length, 1)) - 2));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Summary tiles */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <div style={tileStyle}>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#c9933a" }}>{data.todayViews}</div>
          <div style={labelStyle}>Views Today</div>
        </div>
        <div style={tileStyle}>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#fff" }}>{data.todayUniques}</div>
          <div style={labelStyle}>Unique Visitors</div>
        </div>
        <div style={tileStyle}>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#fff" }}>{data.totalViews}</div>
          <div style={labelStyle}>Views ({data.days}d)</div>
        </div>
      </div>

      {/* Traffic chart */}
      <div style={tileStyle}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Traffic Over Time</span>
          <div style={{ display: "flex", gap: 4 }}>
            {[7, 30, 90].map(d => (
              <button
                key={d}
                onClick={() => setRange(d)}
                style={{
                  padding: "4px 8px",
                  fontSize: 11,
                  fontFamily: "monospace",
                  background: range === d ? "#c9933a" : "transparent",
                  color: range === d ? "#fff" : "rgba(255,255,255,0.4)",
                  border: "none",
                  borderRadius: 4,
                  cursor: "pointer",
                }}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        {days.length === 0 ? (
          <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, textAlign: "center", padding: "32px 0" }}>No traffic data yet</p>
        ) : (
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: "100%", height: 180 }}>
            {yTicks.map(tick => {
              const y = chartTop + plotHeight - (tick / maxViews) * plotHeight;
              return (
                <g key={`y-${tick}`}>
                  <line x1={chartLeft} y1={y} x2={svgWidth - chartRight} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth={0.5} />
                  <text x={chartLeft - 6} y={y + 3} textAnchor="end" fill="rgba(255,255,255,0.3)" fontSize={9} fontFamily="monospace">
                    {tick}
                  </text>
                </g>
              );
            })}
            {days.map((day, i) => {
              const barSpacing = plotWidth / days.length;
              const x = chartLeft + i * barSpacing + (barSpacing - barWidth) / 2;
              const h = Math.max(1, (day.views / maxViews) * plotHeight);
              const y = chartTop + plotHeight - h;
              return (
                <rect key={day.date} x={x} y={y} width={barWidth} height={h} fill="#c9933a" opacity={0.8} rx={1}>
                  <title>{formatDate(day.date)}: {day.views} views, {day.uniques} unique</title>
                </rect>
              );
            })}
            {days.map((day, i) => {
              if (i % labelInterval !== 0 && i !== days.length - 1) return null;
              const barSpacing = plotWidth / days.length;
              const x = chartLeft + i * barSpacing + barSpacing / 2;
              return (
                <text key={`x-${day.date}`} x={x} y={svgHeight - 2} textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize={8} fontFamily="monospace">
                  {formatDate(day.date, true)}
                </text>
              );
            })}
            <line x1={chartLeft} y1={chartTop} x2={chartLeft} y2={chartTop + plotHeight} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
            <line x1={chartLeft} y1={chartTop + plotHeight} x2={svgWidth - chartRight} y2={chartTop + plotHeight} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
          </svg>
        )}
      </div>

      {/* Top pages */}
      {data.topPages.length > 0 && (
        <div style={tileStyle}>
          <button
            onClick={() => setTopPagesOpen(!topPagesOpen)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.4)",
              fontSize: 11,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              cursor: "pointer",
              padding: 0,
            }}
          >
            Top Pages
            <span style={{ transform: topPagesOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
          </button>

          {topPagesOpen && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: "flex", gap: 8, padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.06)", marginBottom: 4 }}>
                <span style={{ flex: 1, fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase" }}>Page</span>
                <span style={{ width: 60, textAlign: "right", fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase" }}>Views</span>
                <span style={{ width: 70, textAlign: "right", fontSize: 10, color: "rgba(255,255,255,0.3)", textTransform: "uppercase" }}>Avg Visit</span>
              </div>
              {data.topPages.map(page => (
                <div key={page.path} style={{ display: "flex", gap: 8, padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                  <span style={{ flex: 1, fontSize: 12, color: "#fff", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{page.path}</span>
                  <span style={{ width: 60, textAlign: "right", fontSize: 13, fontWeight: 600, color: "#fff" }}>{page.views}</span>
                  <span style={{ width: 70, textAlign: "right", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{formatDuration(page.avgDuration)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Device breakdown */}
      {(data.devices.mobile + data.devices.tablet + data.devices.desktop) > 0 && (
        <div style={tileStyle}>
          <div style={{ ...labelStyle, marginBottom: 12, marginTop: 0 }}>Devices</div>
          {(() => {
            const { mobile, tablet, desktop } = data.devices;
            const total = mobile + tablet + desktop || 1;
            const pct = (n: number) => Math.round((n / total) * 100);
            const row = (label: string, count: number) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "4px 0" }}>
                <span style={{ color: "rgba(255,255,255,0.5)" }}>{label}</span>
                <span>
                  <span style={{ fontWeight: 600, color: "#fff" }}>{count.toLocaleString()}</span>
                  <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 11, marginLeft: 4 }}>({pct(count)}%)</span>
                </span>
              </div>
            );
            return (
              <>
                {row("Mobile", mobile)}
                {row("Tablet", tablet)}
                {row("Desktop", desktop)}
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "6px 0 0", borderTop: "1px solid rgba(255,255,255,0.06)", marginTop: 4 }}>
                  <span style={{ color: "rgba(255,255,255,0.5)", fontWeight: 500 }}>Total</span>
                  <span style={{ fontWeight: 600, color: "#fff" }}>{total.toLocaleString()}</span>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
