import React from "react";
import {
    formatCurrencyCompact,
    formatCurrencyFull,
    formatInteger,
    formatPercent
} from "../formatters";
import { BreakdownItem } from "../types";

interface InsightsTabProps {
    currencySymbol: string;
    categoryLabel: string;
    totalRevenue: number | null;
    totalTransactions: number | null;
    totalCancelled: number | null;
    items: BreakdownItem[];
    selectedKeys: string[];
    onSelectItem: (item: BreakdownItem, multiSelect: boolean) => void;
}

export const InsightsTab: React.FC<InsightsTabProps> = ({
    currencySymbol,
    categoryLabel,
    totalRevenue,
    totalTransactions,
    totalCancelled,
    items,
    selectedKeys,
    onSelectItem
}) => {
    if (items.length === 0) {
        return (
            <div className="rbi-empty">
                <div className="rbi-empty-title">No diagnostic insights available</div>
                <p className="rbi-empty-text">
                    Bind <strong>Category</strong> and at least <strong>Revenue</strong> to
                    compute variance and risk diagnostics.
                </p>
            </div>
        );
    }

    const overallAov =
        totalRevenue !== null && totalTransactions !== null && totalTransactions > 0
            ? totalRevenue / totalTransactions
            : null;

    const overallCancelRate =
        totalRevenue !== null && totalCancelled !== null && totalRevenue > 0
            ? totalCancelled / totalRevenue
            : null;

    // Herfindahl-Hirschman concentration index (0..1)
    const hhi = items.reduce((sum, i) => sum + i.share * i.share, 0);
    const concentrationLabel =
        hhi >= 0.4 ? "High concentration" : hhi >= 0.18 ? "Moderate concentration" : "Diversified";

    const aovItems = items
        .filter((i): i is BreakdownItem & { aov: number } => i.aov !== null)
        .slice(0, 8);

    const maxAbsAovDiffPct =
        overallAov && overallAov > 0
            ? aovItems.reduce(
                  (m, i) => Math.max(m, Math.abs((i.aov - overallAov) / overallAov)),
                  0.05
              )
            : 1;

    const cancelWatchlist = items
        .filter((i) => i.cancelRate !== null && i.cancelled !== null && i.cancelled > 0)
        .sort((a, b) => (b.cancelRate ?? 0) - (a.cancelRate ?? 0))
        .slice(0, 6);

    const topRevPerUnitItem = items
        .filter((i) => i.quantity !== null && i.quantity > 0)
        .map((i) => ({ ...i, unitPriceAvg: i.revenue / (i.quantity as number) }))
        .sort((a, b) => b.unitPriceAvg - a.unitPriceAvg)[0];

    const hasSelection = selectedKeys.length > 0;

    return (
        <div className="rbi-stack">
            <section className="rbi-kpi-strip" aria-label="Diagnostic indicators">
                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">Portfolio AOV</span>
                    <span className="rbi-kpi-value">
                        {overallAov !== null
                            ? formatCurrencyFull(overallAov, currencySymbol)
                            : "—"}
                    </span>
                    <span className="rbi-kpi-sub">Benchmark across orders</span>
                </div>

                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">Concentration (HHI)</span>
                    <span className="rbi-kpi-value">{(hhi * 100).toFixed(1)}</span>
                    <span className="rbi-kpi-sub">{concentrationLabel}</span>
                </div>

                <div className="rbi-kpi-card">
                    <span className="rbi-kpi-label">Highest Unit Yield</span>
                    <span className="rbi-kpi-value">
                        {topRevPerUnitItem
                            ? formatCurrencyFull(topRevPerUnitItem.unitPriceAvg, currencySymbol)
                            : "—"}
                    </span>
                    <span className="rbi-kpi-sub">
                        {topRevPerUnitItem ? topRevPerUnitItem.label : "Bind Quantity"}
                    </span>
                </div>

                <div className="rbi-kpi-card rbi-kpi-alert">
                    <span className="rbi-kpi-label">Return Exposure</span>
                    <span className="rbi-kpi-value rbi-text-danger">
                        {overallCancelRate !== null ? formatPercent(overallCancelRate) : "—"}
                    </span>
                    <span className="rbi-kpi-sub">
                        {totalCancelled !== null
                            ? `${formatCurrencyCompact(totalCancelled, currencySymbol)} cancelled`
                            : "Bind Cancelled Value"}
                    </span>
                </div>
            </section>

            <div className="rbi-two-col">
                <section className="rbi-panel">
                    <div className="rbi-panel-header">
                        <div>
                            <h3 className="rbi-panel-title">AOV Variance vs Benchmark</h3>
                            <p className="rbi-panel-hint">
                                {overallAov !== null
                                    ? `Comparing top ${categoryLabel || "categories"} against ${formatCurrencyFull(
                                          overallAov,
                                          currencySymbol
                                      )} avg`
                                    : "Bind Orders to compute AOV variance"}
                            </p>
                        </div>
                    </div>

                    {overallAov === null || aovItems.length === 0 ? (
                        <div className="rbi-panel-empty">
                            Bind <strong>Orders</strong> to unlock ticket variance diagnostics.
                        </div>
                    ) : (
                        <div className="rbi-diag-list">
                            {aovItems.map((item) => {
                                const diffPct = (item.aov - overallAov) / overallAov;
                                const isPos = diffPct >= 0;
                                const barPct = Math.min(
                                    100,
                                    (Math.abs(diffPct) / maxAbsAovDiffPct) * 100
                                );
                                const isSelected = selectedKeys.includes(item.key);
                                const isDimmed = hasSelection && !isSelected;

                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        className={`rbi-diag-row${isSelected ? " is-selected" : ""}${
                                            isDimmed ? " is-dimmed" : ""
                                        }`}
                                        onClick={(e) => onSelectItem(item, e.ctrlKey || e.metaKey)}
                                    >
                                        <div className="rbi-diag-top">
                                            <span className="rbi-rank-label" title={item.label}>
                                                {item.label}
                                            </span>
                                            <span className="rbi-diag-nums">
                                                <span>
                                                    {formatCurrencyFull(item.aov, currencySymbol)}
                                                </span>
                                                <span
                                                    className={
                                                        isPos ? "rbi-text-ok" : "rbi-text-danger"
                                                    }
                                                >
                                                    {isPos ? "+" : ""}
                                                    {formatPercent(diffPct)}
                                                </span>
                                            </span>
                                        </div>
                                        <div className="rbi-var-track">
                                            <div className="rbi-var-half is-neg">
                                                {!isPos && (
                                                    <div
                                                        className="rbi-var-fill is-neg"
                                                        style={{ width: `${barPct}%` }}
                                                    />
                                                )}
                                            </div>
                                            <div className="rbi-var-axis" />
                                            <div className="rbi-var-half is-pos">
                                                {isPos && (
                                                    <div
                                                        className="rbi-var-fill is-pos"
                                                        style={{ width: `${barPct}%` }}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className="rbi-panel">
                    <div className="rbi-panel-header">
                        <div>
                            <h3 className="rbi-panel-title">Cancellation Risk Watchlist</h3>
                            <p className="rbi-panel-hint">
                                Highest return rate by {categoryLabel || "category"}
                            </p>
                        </div>
                    </div>

                    {cancelWatchlist.length === 0 ? (
                        <div className="rbi-panel-empty">
                            Bind <strong>Cancelled Value</strong> to identify return hotspots.
                        </div>
                    ) : (
                        <table className="rbi-table">
                            <thead>
                                <tr>
                                    <th>{categoryLabel || "Category"}</th>
                                    <th className="is-num">Cancel %</th>
                                    <th className="is-num">Cancelled</th>
                                    <th className="is-num">Orders</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cancelWatchlist.map((item) => {
                                    const isSelected = selectedKeys.includes(item.key);
                                    const isDimmed = hasSelection && !isSelected;
                                    return (
                                        <tr
                                            key={item.key}
                                            className={`${isSelected ? "is-selected" : ""}${
                                                isDimmed ? " is-dimmed" : ""
                                            }`}
                                            onClick={(e) =>
                                                onSelectItem(item, e.ctrlKey || e.metaKey)
                                            }
                                        >
                                            <td className="rbi-cell-label" title={item.label}>
                                                <span className="rbi-cell-label-text">
                                                    {item.label}
                                                </span>
                                            </td>
                                            <td className="is-num rbi-text-danger">
                                                {formatPercent(item.cancelRate ?? 0)}
                                            </td>
                                            <td className="is-num">
                                                {formatCurrencyCompact(
                                                    item.cancelled ?? 0,
                                                    currencySymbol
                                                )}
                                            </td>
                                            <td className="is-num">
                                                {item.transactions !== null
                                                    ? formatInteger(item.transactions)
                                                    : "—"}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </section>
            </div>
        </div>
    );
};
