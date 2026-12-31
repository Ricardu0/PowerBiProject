import React, { useEffect, useState } from "react";
import { RetailAnalyticsProps, VisualPage } from "../types";
import { BreakdownTab } from "./BreakdownTab";
import { DistributionTab } from "./DistributionTab";
import { InsightsTab } from "./InsightsTab";
import { OverviewTab } from "./OverviewTab";

const TABS: Array<{ id: VisualPage; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "breakdown", label: "Breakdown" },
    { id: "pareto", label: "Pareto" },
    { id: "insights", label: "Insights" }
];

export const RetailAnalyticsApp: React.FC<RetailAnalyticsProps> = ({
    title,
    subtitle,
    currencySymbol,
    accentColor,
    backgroundColor,
    topRows,
    defaultPage,
    categoryLabel,
    hasQuantity,
    hasTransactions,
    hasCancelled,
    totalRevenue,
    totalQuantity,
    totalTransactions,
    totalCancelled,
    items,
    selectedKeys,
    onSelectItem,
    onClearSelection,
    width,
    height
}) => {
    const [activePage, setActivePage] = useState<VisualPage>(defaultPage);

    useEffect(() => {
        setActivePage(defaultPage);
    }, [defaultPage]);

    const hasData =
        totalRevenue !== null ||
        totalQuantity !== null ||
        totalTransactions !== null ||
        totalCancelled !== null ||
        items.length > 0;

    return (
        <div
            className="rbi-root"
            style={{
                backgroundColor,
                width: Math.max(width, 0),
                height: Math.max(height, 0),
                ["--rbi-accent" as string]: accentColor
            }}
        >
            <header className="rbi-header">
                <div className="rbi-heading">
                    <h2 className="rbi-title">{title || "RetailBI Analytics"}</h2>
                    <span className="rbi-subtitle">
                        {subtitle || "Online Retail II"}
                        {categoryLabel ? ` · ${categoryLabel}` : ""}
                    </span>
                </div>

                <div className="rbi-header-controls">
                    {selectedKeys.length > 0 && (
                        <button
                            type="button"
                            className="rbi-clear-btn"
                            onClick={onClearSelection}
                        >
                            Clear filter ({selectedKeys.length})
                        </button>
                    )}

                    <nav className="rbi-tabs" role="tablist" aria-label="Dashboard pages">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={activePage === tab.id}
                                className={`rbi-tab${activePage === tab.id ? " is-active" : ""}`}
                                onClick={() => setActivePage(tab.id)}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>
            </header>

            <main className="rbi-body">
                {!hasData ? (
                    <div className="rbi-empty">
                        <div className="rbi-empty-title">Bind fields from the Star Schema</div>
                        <p className="rbi-empty-text">
                            Drop <strong>dim_customer[rfm_segment]</strong>,{" "}
                            <strong>fact_sales[country]</strong>, or{" "}
                            <strong>dim_date[year_month]</strong> into <em>Category</em>, then
                            bind <strong>[Gross Revenue]</strong>, <strong>[Units Sold]</strong>,{" "}
                            <strong>[Total Orders]</strong>, and optional{" "}
                            <strong>[Cancelled Value]</strong>.
                        </p>
                    </div>
                ) : activePage === "overview" ? (
                    <OverviewTab
                        currencySymbol={currencySymbol}
                        topRows={topRows}
                        categoryLabel={categoryLabel}
                        totalRevenue={totalRevenue}
                        totalQuantity={totalQuantity}
                        totalTransactions={totalTransactions}
                        totalCancelled={totalCancelled}
                        items={items}
                        selectedKeys={selectedKeys}
                        onSelectItem={onSelectItem}
                        onOpenBreakdown={() => setActivePage("breakdown")}
                    />
                ) : activePage === "breakdown" ? (
                    <BreakdownTab
                        currencySymbol={currencySymbol}
                        categoryLabel={categoryLabel}
                        hasQuantity={hasQuantity}
                        hasTransactions={hasTransactions}
                        hasCancelled={hasCancelled}
                        items={items}
                        selectedKeys={selectedKeys}
                        onSelectItem={onSelectItem}
                    />
                ) : activePage === "pareto" ? (
                    <DistributionTab
                        currencySymbol={currencySymbol}
                        categoryLabel={categoryLabel}
                        items={items}
                        accentColor={accentColor}
                    />
                ) : (
                    <InsightsTab
                        currencySymbol={currencySymbol}
                        categoryLabel={categoryLabel}
                        totalRevenue={totalRevenue}
                        totalTransactions={totalTransactions}
                        totalCancelled={totalCancelled}
                        items={items}
                        selectedKeys={selectedKeys}
                        onSelectItem={onSelectItem}
                    />
                )}
            </main>
        </div>
    );
};
