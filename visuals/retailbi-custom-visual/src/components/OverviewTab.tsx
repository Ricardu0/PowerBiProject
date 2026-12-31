import React from "react";
import {
    formatCurrencyCompact,
    formatCurrencyFull,
    formatInteger,
    formatIntegerCompact,
    formatPercent
} from "../formatters";
import { BreakdownItem } from "../types";

interface OverviewTabProps {
    currencySymbol: string;
    topRows: number;
    categoryLabel: string;
    totalRevenue: number | null;
    totalQuantity: number | null;
    totalTransactions: number | null;
    totalCancelled: number | null;
    items: BreakdownItem[];
    selectedKeys: string[];
    onSelectItem: (item: BreakdownItem, multiSelect: boolean) => void;
    onOpenBreakdown: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
    currencySymbol,
    topRows,
    categoryLabel,
    totalRevenue,
    totalQuantity,
    totalTransactions,
    totalCancelled,
    items,
    selectedKeys,
    onSelectItem,
    onOpenBreakdown
}) => {
    const netRevenue =
        totalRevenue !== null && totalCancelled !== null
            ? totalRevenue - totalCancelled
            : null;

    const cancelRate =
        totalRevenue !== null && totalCancelled !== null && totalRevenue > 0
            ? totalCancelled / totalRevenue
            : null;

    const aov =
        totalRevenue !== null && totalTransactions !== null && totalTransactions > 0
            ? totalRevenue / totalTransactions
            : null;

    const unitsPerOrder =
        totalQuantity !== null && totalTransactions !== null && totalTransactions > 0
            ? totalQuantity / totalTransactions
            : null;

    const avgPricePerUnit =
        totalRevenue !== null && totalQuantity !== null && totalQuantity > 0
            ? totalRevenue / totalQuantity
            : null;

    const avgCategoryRevenue =
        totalRevenue !== null && items.length > 0 ? totalRevenue / items.length : null;

    const medianCategoryRevenue = (() => {
        if (items.length === 0) {
            return null;
        }
        const mid = Math.floor(items.length / 2);
        return items.length % 2 === 0
            ? (items[mid - 1].revenue + items[mid].revenue) / 2
            : items[mid].revenue;
    })();

    const visibleItems = items.slice(0, Math.max(3, topRows));
    const maxRevenue = visibleItems.reduce((m, item) => Math.max(m, item.revenue), 0);
    const hasSelection = selectedKeys.length > 0;
    const topItem = items[0];
    const top3Share = items.slice(0, 3).reduce((acc, i) => acc + i.share, 0);

    return (
        <div className="rbi-stack">
            <section className="rbi-kpi-strip" aria-label="Key performance indicators">
                {totalRevenue !== null && (
                    <div className="rbi-kpi-card">
                        <span className="rbi-kpi-label">Gross Revenue</span>
                        <span
                            className="rbi-kpi-value"
                            title={formatCurrencyFull(totalRevenue, currencySymbol)}
                        >
                            {formatCurrencyCompact(totalRevenue, currencySymbol)}
                        </span>
                        <span className="rbi-kpi-sub">
                            {formatCurrencyFull(totalRevenue, currencySymbol)}
                        </span>
                    </div>
                )}

                {netRevenue !== null && (
                    <div className="rbi-kpi-card">
                        <span className="rbi-kpi-label">Net Revenue</span>
                        <span
                            className="rbi-kpi-value"
                            title={formatCurrencyFull(netRevenue, currencySymbol)}
                        >
                            {formatCurrencyCompact(netRevenue, currencySymbol)}
                        </span>
                        <span className="rbi-kpi-sub">
                            {totalRevenue && totalRevenue > 0
                                ? `${formatPercent(netRevenue / totalRevenue)} retention`
                                : "After returns"}
                        </span>
                    </div>
                )}

                {totalCancelled !== null && (
                    <div className="rbi-kpi-card rbi-kpi-alert">
                        <span className="rbi-kpi-label">Cancelled Value</span>
                        <span
                            className="rbi-kpi-value rbi-text-danger"
                            title={formatCurrencyFull(totalCancelled, currencySymbol)}
                        >
                            {formatCurrencyCompact(totalCancelled, currencySymbol)}
                        </span>
                        <span className="rbi-kpi-sub">
                            {cancelRate !== null
                                ? `${formatPercent(cancelRate)} of gross revenue`
                                : "Returned orders"}
                        </span>
                    </div>
                )}

                {totalTransactions !== null && (
                    <div className="rbi-kpi-card">
                        <span className="rbi-kpi-label">Orders</span>
                        <span className="rbi-kpi-value" title={formatInteger(totalTransactions)}>
                            {formatIntegerCompact(totalTransactions)}
                        </span>
                        <span className="rbi-kpi-sub">
                            {aov !== null
                                ? `AOV ${formatCurrencyFull(aov, currencySymbol)}`
                                : "Distinct invoices"}
                        </span>
                    </div>
                )}

                {totalQuantity !== null && (
                    <div className="rbi-kpi-card">
                        <span className="rbi-kpi-label">Units Sold</span>
                        <span className="rbi-kpi-value" title={formatInteger(totalQuantity)}>
                            {formatIntegerCompact(totalQuantity)}
                        </span>
                        <span className="rbi-kpi-sub">
                            {unitsPerOrder !== null
                                ? `${unitsPerOrder.toFixed(1)} units / order`
                                : "Total quantity"}
                        </span>
                    </div>
                )}
            </section>

            {items.length > 0 && (
                <section className="rbi-bench-strip" aria-label="Portfolio benchmarks">
                    <div className="rbi-bench-item">
                        <span className="rbi-bench-label">Active {categoryLabel || "Categories"}</span>
                        <span className="rbi-bench-value">{formatInteger(items.length)}</span>
                    </div>
                    {avgCategoryRevenue !== null && (
                        <div className="rbi-bench-item">
                            <span className="rbi-bench-label">Mean / Category</span>
                            <span className="rbi-bench-value">
                                {formatCurrencyCompact(avgCategoryRevenue, currencySymbol)}
                            </span>
                        </div>
                    )}
                    {medianCategoryRevenue !== null && (
                        <div className="rbi-bench-item">
                            <span className="rbi-bench-label">Median / Category</span>
                            <span className="rbi-bench-value">
                                {formatCurrencyCompact(medianCategoryRevenue, currencySymbol)}
                            </span>
                        </div>
                    )}
                    {avgPricePerUnit !== null && (
                        <div className="rbi-bench-item">
                            <span className="rbi-bench-label">Avg Unit Price</span>
                            <span className="rbi-bench-value">
                                {formatCurrencyFull(avgPricePerUnit, currencySymbol)}
                            </span>
                        </div>
                    )}
                </section>
            )}

            {visibleItems.length > 0 && (
                <section className="rbi-panel">
                    <div className="rbi-panel-header">
                        <div>
                            <h3 className="rbi-panel-title">
                                Top {visibleItems.length} by {categoryLabel || "Category"}
                            </h3>
                            <p className="rbi-panel-hint">
                                Click any row to cross-filter · Ctrl+click for multi-select
                            </p>
                        </div>
                        {items.length > visibleItems.length && (
                            <button
                                type="button"
                                className="rbi-link-btn"
                                onClick={onOpenBreakdown}
                            >
                                View all {items.length} →
                            </button>
                        )}
                    </div>

                    <div className="rbi-rank-list">
                        {visibleItems.map((item, idx) => {
                            const widthPct =
                                maxRevenue > 0 ? Math.max((item.revenue / maxRevenue) * 100, 1.5) : 0;
                            const isSelected = selectedKeys.includes(item.key);
                            const isDimmed = hasSelection && !isSelected;

                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    className={`rbi-rank-row${isSelected ? " is-selected" : ""}${
                                        isDimmed ? " is-dimmed" : ""
                                    }`}
                                    onClick={(e) => onSelectItem(item, e.ctrlKey || e.metaKey)}
                                >
                                    <span className="rbi-rank-idx">{idx + 1}</span>
                                    <div className="rbi-rank-main">
                                        <div className="rbi-rank-top">
                                            <span className="rbi-rank-label" title={item.label}>
                                                {item.label}
                                            </span>
                                            <span className="rbi-rank-metrics">
                                                <span className="rbi-num-strong">
                                                    {formatCurrencyCompact(
                                                        item.revenue,
                                                        currencySymbol
                                                    )}
                                                </span>
                                                <span className="rbi-rank-share">
                                                    {formatPercent(item.share)}
                                                </span>
                                                <span className="rbi-rank-cum">
                                                    Σ {formatPercent(item.cumulativeShare, 0)}
                                                </span>
                                            </span>
                                        </div>
                                        <div className="rbi-bar-track">
                                            <div
                                                className="rbi-bar-fill"
                                                style={{ width: `${widthPct}%` }}
                                            />
                                        </div>
                                        {(item.quantity !== null ||
                                            item.transactions !== null ||
                                            item.aov !== null ||
                                            item.netRevenue !== null ||
                                            item.cancelRate !== null) && (
                                            <div className="rbi-rank-meta">
                                                {item.netRevenue !== null && (
                                                    <span>
                                                        Net{" "}
                                                        {formatCurrencyCompact(
                                                            item.netRevenue,
                                                            currencySymbol
                                                        )}
                                                    </span>
                                                )}
                                                {item.quantity !== null && (
                                                    <span>
                                                        {formatIntegerCompact(item.quantity)} units
                                                    </span>
                                                )}
                                                {item.transactions !== null && (
                                                    <span>
                                                        {formatInteger(item.transactions)} orders
                                                    </span>
                                                )}
                                                {item.aov !== null && (
                                                    <span>
                                                        AOV{" "}
                                                        {formatCurrencyFull(
                                                            item.aov,
                                                            currencySymbol
                                                        )}
                                                    </span>
                                                )}
                                                {item.cancelRate !== null &&
                                                    item.cancelRate > 0 && (
                                                        <span className="rbi-text-danger">
                                                            {formatPercent(item.cancelRate)}{" "}
                                                            cancelled
                                                        </span>
                                                    )}
                                            </div>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {topItem && (
                        <div className="rbi-insight-bar">
                            <span className="rbi-insight-tag">Summary</span>
                            <span>
                                <strong>{topItem.label}</strong> leads with{" "}
                                <strong>{formatPercent(topItem.share)}</strong> of revenue
                                {avgCategoryRevenue !== null && avgCategoryRevenue > 0 && (
                                    <>
                                        {" "}
                                        ({(topItem.revenue / avgCategoryRevenue).toFixed(1)}× avg)
                                    </>
                                )}
                                {items.length >= 3 && (
                                    <>
                                        {" "}
                                        · Top 3 represent{" "}
                                        <strong>{formatPercent(top3Share)}</strong>
                                    </>
                                )}
                            </span>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};
