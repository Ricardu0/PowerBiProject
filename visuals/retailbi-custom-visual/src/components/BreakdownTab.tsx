import React, { useMemo, useState } from "react";
import {
    formatCurrencyCompact,
    formatCurrencyFull,
    formatInteger,
    formatPercent
} from "../formatters";
import { BreakdownItem } from "../types";

type SortKey =
    | "label"
    | "revenue"
    | "netRevenue"
    | "share"
    | "cumulativeShare"
    | "quantity"
    | "transactions"
    | "aov"
    | "cancelRate";

type QuickFilter = "all" | "top10" | "above_avg" | "high_cancel";

interface BreakdownTabProps {
    currencySymbol: string;
    categoryLabel: string;
    hasQuantity: boolean;
    hasTransactions: boolean;
    hasCancelled: boolean;
    items: BreakdownItem[];
    selectedKeys: string[];
    onSelectItem: (item: BreakdownItem, multiSelect: boolean) => void;
}

export const BreakdownTab: React.FC<BreakdownTabProps> = ({
    currencySymbol,
    categoryLabel,
    hasQuantity,
    hasTransactions,
    hasCancelled,
    items,
    selectedKeys,
    onSelectItem
}) => {
    const [search, setSearch] = useState("");
    const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
    const [sortKey, setSortKey] = useState<SortKey>("revenue");
    const [sortAsc, setSortAsc] = useState(false);

    const avgRevenue = useMemo(
        () =>
            items.length > 0
                ? items.reduce((s, i) => s + i.revenue, 0) / items.length
                : 0,
        [items]
    );

    const handleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortAsc((prev) => !prev);
        } else {
            setSortKey(key);
            setSortAsc(key === "label" || key === "cumulativeShare");
        }
    };

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        let base = items;

        if (quickFilter === "top10") {
            base = base.slice(0, 10);
        } else if (quickFilter === "above_avg") {
            base = base.filter((i) => i.revenue >= avgRevenue);
        } else if (quickFilter === "high_cancel") {
            base = base.filter((i) => (i.cancelRate ?? 0) >= 0.05);
        }

        if (q) {
            base = base.filter((i) => i.label.toLowerCase().includes(q));
        }

        return [...base].sort((a, b) => {
            if (sortKey === "label") {
                return a.label.localeCompare(b.label) * (sortAsc ? 1 : -1);
            }
            const av = a[sortKey] ?? -1;
            const bv = b[sortKey] ?? -1;
            return (av - bv) * (sortAsc ? 1 : -1);
        });
    }, [items, search, quickFilter, avgRevenue, sortKey, sortAsc]);

    const maxRevenue = useMemo(
        () => filteredItems.reduce((m, i) => Math.max(m, i.revenue), 0),
        [filteredItems]
    );

    const totalAllRevenue = useMemo(
        () => items.reduce((s, i) => s + i.revenue, 0),
        [items]
    );
    const totalFilteredRevenue = useMemo(
        () => filteredItems.reduce((s, i) => s + i.revenue, 0),
        [filteredItems]
    );
    const totalFilteredNet = useMemo(
        () => filteredItems.reduce((s, i) => s + (i.netRevenue ?? i.revenue), 0),
        [filteredItems]
    );
    const totalFilteredQty = useMemo(
        () => filteredItems.reduce((s, i) => s + (i.quantity ?? 0), 0),
        [filteredItems]
    );
    const totalFilteredOrders = useMemo(
        () => filteredItems.reduce((s, i) => s + (i.transactions ?? 0), 0),
        [filteredItems]
    );
    const totalFilteredCancel = useMemo(
        () => filteredItems.reduce((s, i) => s + (i.cancelled ?? 0), 0),
        [filteredItems]
    );

    const hasSelection = selectedKeys.length > 0;

    const arrow = (key: SortKey) => {
        if (sortKey !== key) {
            return <span className="rbi-sort-idle">↕</span>;
        }
        return <span className="rbi-sort-active">{sortAsc ? "↑" : "↓"}</span>;
    };

    return (
        <section className="rbi-panel rbi-panel-fill">
            <div className="rbi-table-toolbar">
                <div className="rbi-toolbar-left">
                    <input
                        type="text"
                        className="rbi-search"
                        placeholder={`Filter ${categoryLabel || "categories"}...`}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Filter categories"
                    />
                    <div className="rbi-pill-group" role="group" aria-label="Quick filters">
                        <button
                            type="button"
                            className={`rbi-pill${quickFilter === "all" ? " is-active" : ""}`}
                            onClick={() => setQuickFilter("all")}
                        >
                            All
                        </button>
                        <button
                            type="button"
                            className={`rbi-pill${quickFilter === "top10" ? " is-active" : ""}`}
                            onClick={() => setQuickFilter("top10")}
                        >
                            Top 10
                        </button>
                        <button
                            type="button"
                            className={`rbi-pill${quickFilter === "above_avg" ? " is-active" : ""}`}
                            onClick={() => setQuickFilter("above_avg")}
                        >
                            Above Avg
                        </button>
                        {hasCancelled && (
                            <button
                                type="button"
                                className={`rbi-pill${
                                    quickFilter === "high_cancel" ? " is-active" : ""
                                }`}
                                onClick={() => setQuickFilter("high_cancel")}
                            >
                                Cancel ≥ 5%
                            </button>
                        )}
                    </div>
                </div>
                <span className="rbi-count-label">
                    {filteredItems.length} of {items.length} rows
                </span>
            </div>

            <div className="rbi-table-wrap">
                <table className="rbi-table">
                    <thead>
                        <tr>
                            <th>
                                <button type="button" onClick={() => handleSort("label")}>
                                    {categoryLabel || "Category"} {arrow("label")}
                                </button>
                            </th>
                            <th className="is-num">
                                <button type="button" onClick={() => handleSort("revenue")}>
                                    Gross {arrow("revenue")}
                                </button>
                            </th>
                            {hasCancelled && (
                                <th className="is-num">
                                    <button type="button" onClick={() => handleSort("netRevenue")}>
                                        Net {arrow("netRevenue")}
                                    </button>
                                </th>
                            )}
                            <th className="is-num rbi-col-share">
                                <button type="button" onClick={() => handleSort("share")}>
                                    Share {arrow("share")}
                                </button>
                            </th>
                            <th className="is-num">
                                <button
                                    type="button"
                                    onClick={() => handleSort("cumulativeShare")}
                                >
                                    Cum % {arrow("cumulativeShare")}
                                </button>
                            </th>
                            {hasQuantity && (
                                <th className="is-num">
                                    <button type="button" onClick={() => handleSort("quantity")}>
                                        Units {arrow("quantity")}
                                    </button>
                                </th>
                            )}
                            {hasTransactions && (
                                <th className="is-num">
                                    <button
                                        type="button"
                                        onClick={() => handleSort("transactions")}
                                    >
                                        Orders {arrow("transactions")}
                                    </button>
                                </th>
                            )}
                            {hasTransactions && (
                                <th className="is-num">
                                    <button type="button" onClick={() => handleSort("aov")}>
                                        AOV {arrow("aov")}
                                    </button>
                                </th>
                            )}
                            {hasCancelled && (
                                <th className="is-num">
                                    <button type="button" onClick={() => handleSort("cancelRate")}>
                                        Cancel % {arrow("cancelRate")}
                                    </button>
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredItems.length === 0 ? (
                            <tr>
                                <td colSpan={9} className="rbi-table-empty">
                                    No rows match the current filter.
                                </td>
                            </tr>
                        ) : (
                            filteredItems.map((item) => {
                                const isSelected = selectedKeys.includes(item.key);
                                const isDimmed = hasSelection && !isSelected;
                                const barW =
                                    maxRevenue > 0 ? (item.revenue / maxRevenue) * 100 : 0;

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
                                        <td
                                            className="is-num"
                                            title={formatCurrencyFull(item.revenue, currencySymbol)}
                                        >
                                            {formatCurrencyCompact(item.revenue, currencySymbol)}
                                        </td>
                                        {hasCancelled && (
                                            <td className="is-num">
                                                {item.netRevenue !== null
                                                    ? formatCurrencyCompact(
                                                          item.netRevenue,
                                                          currencySymbol
                                                      )
                                                    : "—"}
                                            </td>
                                        )}
                                        <td className="is-num rbi-col-share">
                                            <div className="rbi-inline-bar-cell">
                                                <div className="rbi-mini-track">
                                                    <div
                                                        className="rbi-mini-fill"
                                                        style={{ width: `${barW}%` }}
                                                    />
                                                </div>
                                                <span>{formatPercent(item.share)}</span>
                                            </div>
                                        </td>
                                        <td className="is-num">
                                            {formatPercent(item.cumulativeShare)}
                                        </td>
                                        {hasQuantity && (
                                            <td className="is-num">
                                                {item.quantity !== null
                                                    ? formatInteger(item.quantity)
                                                    : "—"}
                                            </td>
                                        )}
                                        {hasTransactions && (
                                            <td className="is-num">
                                                {item.transactions !== null
                                                    ? formatInteger(item.transactions)
                                                    : "—"}
                                            </td>
                                        )}
                                        {hasTransactions && (
                                            <td className="is-num">
                                                {item.aov !== null
                                                    ? formatCurrencyFull(item.aov, currencySymbol)
                                                    : "—"}
                                            </td>
                                        )}
                                        {hasCancelled && (
                                            <td
                                                className={`is-num${
                                                    (item.cancelRate ?? 0) >= 0.05
                                                        ? " rbi-text-danger"
                                                        : ""
                                                }`}
                                            >
                                                {item.cancelRate !== null
                                                    ? formatPercent(item.cancelRate)
                                                    : "—"}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                    {filteredItems.length > 0 && (
                        <tfoot>
                            <tr>
                                <td>Total ({filteredItems.length})</td>
                                <td className="is-num">
                                    {formatCurrencyCompact(totalFilteredRevenue, currencySymbol)}
                                </td>
                                {hasCancelled && (
                                    <td className="is-num">
                                        {formatCurrencyCompact(totalFilteredNet, currencySymbol)}
                                    </td>
                                )}
                                <td className="is-num">
                                    {formatPercent(
                                        totalAllRevenue > 0
                                            ? totalFilteredRevenue / totalAllRevenue
                                            : 0
                                    )}
                                </td>
                                <td className="is-num">—</td>
                                {hasQuantity && (
                                    <td className="is-num">{formatInteger(totalFilteredQty)}</td>
                                )}
                                {hasTransactions && (
                                    <td className="is-num">
                                        {formatInteger(totalFilteredOrders)}
                                    </td>
                                )}
                                {hasTransactions && (
                                    <td className="is-num">
                                        {totalFilteredOrders > 0
                                            ? formatCurrencyFull(
                                                  totalFilteredRevenue / totalFilteredOrders,
                                                  currencySymbol
                                              )
                                            : "—"}
                                    </td>
                                )}
                                {hasCancelled && (
                                    <td className="is-num">
                                        {totalFilteredRevenue > 0
                                            ? formatPercent(
                                                  totalFilteredCancel / totalFilteredRevenue
                                              )
                                            : "—"}
                                    </td>
                                )}
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
        </section>
    );
};
