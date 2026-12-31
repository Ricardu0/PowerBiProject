import React from "react";
import { formatCurrencyCompact, formatInteger, formatPercent } from "../formatters";
import { BreakdownItem } from "../types";

interface DistributionTabProps {
    currencySymbol: string;
    categoryLabel: string;
    items: BreakdownItem[];
    accentColor: string;
}

interface AbcBucket {
    name: string;
    rule: string;
    count: number;
    revenue: number;
    share: number;
}

export const DistributionTab: React.FC<DistributionTabProps> = ({
    currencySymbol,
    categoryLabel,
    items,
    accentColor
}) => {
    if (items.length === 0) {
        return (
            <div className="rbi-empty">
                <div className="rbi-empty-title">No categories available</div>
                <p className="rbi-empty-text">
                    Add a field to <strong>Category</strong> to render Pareto concentration.
                </p>
            </div>
        );
    }

    const chartItems = items.slice(0, 12);
    const maxRev = chartItems.reduce((m, i) => Math.max(m, i.revenue), 0);

    const top1 = items.slice(0, 1).reduce((s, i) => s + i.share, 0);
    const top3 = items.slice(0, 3).reduce((s, i) => s + i.share, 0);
    const top5 = items.slice(0, 5).reduce((s, i) => s + i.share, 0);
    const countTo80 = (() => {
        const idx = items.findIndex((i) => i.cumulativeShare >= 0.8);
        return idx === -1 ? items.length : idx + 1;
    })();

    const totalRev = items.reduce((s, i) => s + i.revenue, 0);
    const abcBuckets: AbcBucket[] = (() => {
        const aItems: BreakdownItem[] = [];
        const bItems: BreakdownItem[] = [];
        const cItems: BreakdownItem[] = [];

        items.forEach((item, idx) => {
            if (idx === 0 || item.cumulativeShare <= 0.8) {
                aItems.push(item);
            } else if (item.cumulativeShare <= 0.95) {
                bItems.push(item);
            } else {
                cItems.push(item);
            }
        });

        const build = (name: string, rule: string, list: BreakdownItem[]): AbcBucket => {
            const rev = list.reduce((s, i) => s + i.revenue, 0);
            return {
                name,
                rule,
                count: list.length,
                revenue: rev,
                share: totalRev > 0 ? rev / totalRev : 0
            };
        };

        return [
            build("Class A", "Core drivers (≤ 80% cum.)", aItems),
            build("Class B", "Secondary (80% – 95%)", bItems),
            build("Class C", "Long tail (> 95%)", cItems)
        ];
    })();

    // Clean SVG coordinate system
    const svgW = 680;
    const svgH = 210;
    const padL = 44;
    const padR = 44;
    const padT = 16;
    const padB = 50;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const step = plotW / chartItems.length;
    const barW = Math.min(34, step * 0.62);

    const linePoints = chartItems
        .map((item, idx) => {
            const x = padL + idx * step + step / 2;
            const y = padT + plotH * (1 - Math.min(1, item.cumulativeShare));
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    const y80 = padT + plotH * 0.2;

    return (
        <div className="rbi-stack">
            <section className="rbi-kpi-strip" aria-label="Concentration metrics">
                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">Top 1 Share</span>
                    <span className="rbi-kpi-value">{formatPercent(top1)}</span>
                    <span className="rbi-kpi-sub">{items[0].label}</span>
                </div>
                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">Top 3 Share</span>
                    <span className="rbi-kpi-value">{formatPercent(top3)}</span>
                    <span className="rbi-kpi-sub">Combined concentration</span>
                </div>
                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">Top 5 Share</span>
                    <span className="rbi-kpi-value">{formatPercent(top5)}</span>
                    <span className="rbi-kpi-sub">Leading group</span>
                </div>
                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">80% Threshold</span>
                    <span className="rbi-kpi-value">
                        {countTo80} / {items.length}
                    </span>
                    <span className="rbi-kpi-sub">
                        {formatPercent(countTo80 / items.length)} of categories
                    </span>
                </div>
            </section>

            <section className="rbi-panel">
                <div className="rbi-panel-header">
                    <div>
                        <h3 className="rbi-panel-title">
                            Pareto Analysis — {categoryLabel || "Category"}
                        </h3>
                        <p className="rbi-panel-hint">
                            Revenue bars vs cumulative share (top {chartItems.length} of{" "}
                            {items.length})
                        </p>
                    </div>
                    <div className="rbi-legend">
                        <span className="rbi-legend-item">
                            <span
                                className="rbi-legend-swatch"
                                style={{ backgroundColor: accentColor }}
                            />
                            Revenue
                        </span>
                        <span className="rbi-legend-item">
                            <span className="rbi-legend-line" />
                            Cumulative %
                        </span>
                    </div>
                </div>

                <div className="rbi-svg-wrap">
                    <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="rbi-pareto-svg"
                        role="img"
                        aria-label="Pareto chart"
                    >
                        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                            const y = padT + plotH * (1 - tick);
                            return (
                                <g key={tick}>
                                    <line
                                        x1={padL}
                                        y1={y}
                                        x2={svgW - padR}
                                        y2={y}
                                        stroke="#eef2f6"
                                        strokeWidth={1}
                                    />
                                    <text
                                        x={padL - 8}
                                        y={y + 3}
                                        textAnchor="end"
                                        fontSize={9.5}
                                        fill="#6b7280"
                                    >
                                        {formatCurrencyCompact(maxRev * tick, currencySymbol)}
                                    </text>
                                    <text
                                        x={svgW - padR + 8}
                                        y={y + 3}
                                        textAnchor="start"
                                        fontSize={9.5}
                                        fill="#6b7280"
                                    >
                                        {Math.round(tick * 100)}%
                                    </text>
                                </g>
                            );
                        })}

                        <line
                            x1={padL}
                            y1={y80}
                            x2={svgW - padR}
                            y2={y80}
                            stroke="#be123c"
                            strokeWidth={1}
                            strokeDasharray="4 4"
                            opacity={0.7}
                        />
                        <text
                            x={svgW - padR - 4}
                            y={y80 - 4}
                            textAnchor="end"
                            fontSize={9}
                            fontWeight={600}
                            fill="#be123c"
                        >
                            80%
                        </text>

                        {chartItems.map((item, idx) => {
                            const xCenter = padL + idx * step + step / 2;
                            const h = maxRev > 0 ? (item.revenue / maxRev) * plotH : 0;
                            const y = padT + plotH - h;
                            const shortLabel =
                                item.label.length > 10
                                    ? `${item.label.slice(0, 9)}…`
                                    : item.label;

                            return (
                                <g key={item.key}>
                                    <rect
                                        x={xCenter - barW / 2}
                                        y={y}
                                        width={barW}
                                        height={Math.max(1, h)}
                                        rx={2}
                                        fill={accentColor}
                                        opacity={0.88}
                                    >
                                        <title>
                                            {item.label}:{" "}
                                            {formatCurrencyCompact(item.revenue, currencySymbol)} (
                                            {formatPercent(item.share)} · cum{" "}
                                            {formatPercent(item.cumulativeShare)})
                                        </title>
                                    </rect>
                                    <text
                                        x={xCenter}
                                        y={padT + plotH + 14}
                                        textAnchor="end"
                                        fontSize={9.5}
                                        fill="#374151"
                                        transform={`rotate(-28 ${xCenter} ${padT + plotH + 14})`}
                                    >
                                        {shortLabel}
                                    </text>
                                </g>
                            );
                        })}

                        <polyline
                            fill="none"
                            stroke="#111827"
                            strokeWidth={2}
                            points={linePoints}
                        />

                        {chartItems.map((item, idx) => {
                            const x = padL + idx * step + step / 2;
                            const y = padT + plotH * (1 - Math.min(1, item.cumulativeShare));
                            return (
                                <circle
                                    key={`pt-${item.key}`}
                                    cx={x}
                                    cy={y}
                                    r={3}
                                    fill="#ffffff"
                                    stroke="#111827"
                                    strokeWidth={1.8}
                                >
                                    <title>
                                        Cumulative: {formatPercent(item.cumulativeShare)}
                                    </title>
                                </circle>
                            );
                        })}
                    </svg>
                </div>
            </section>

            <section className="rbi-panel">
                <div className="rbi-panel-header">
                    <div>
                        <h3 className="rbi-panel-title">ABC Classification Summary</h3>
                        <p className="rbi-panel-hint">
                            Segmenting {items.length} categories into revenue tiers
                        </p>
                    </div>
                </div>
                <table className="rbi-table">
                    <thead>
                        <tr>
                            <th>Tier</th>
                            <th>Rule</th>
                            <th className="is-num">Categories</th>
                            <th className="is-num">% Count</th>
                            <th className="is-num">Revenue</th>
                            <th className="is-num">% Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
                        {abcBuckets.map((bucket) => (
                            <tr key={bucket.name}>
                                <td className="rbi-cell-label-text">{bucket.name}</td>
                                <td className="rbi-muted-cell">{bucket.rule}</td>
                                <td className="is-num">{formatInteger(bucket.count)}</td>
                                <td className="is-num">
                                    {formatPercent(bucket.count / items.length)}
                                </td>
                                <td className="is-num">
                                    {formatCurrencyCompact(bucket.revenue, currencySymbol)}
                                </td>
                                <td className="is-num">{formatPercent(bucket.share)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
        </div>
    );
};
