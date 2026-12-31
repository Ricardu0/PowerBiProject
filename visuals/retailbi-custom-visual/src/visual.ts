"use strict";

import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import React from "react";
import { createRoot, Root } from "react-dom/client";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import IVisualEventService = powerbi.extensibility.IVisualEventService;
import DataViewValueColumn = powerbi.DataViewValueColumn;

import { RetailAnalyticsApp } from "./components/RetailAnalyticsApp";
import { VisualFormattingSettingsModel } from "./settings";
import { BreakdownItem, RetailAnalyticsProps, VisualPage } from "./types";

function findValueColumnByRole(
    values: powerbi.DataViewValueColumns | undefined,
    roleName: string
): DataViewValueColumn | undefined {
    if (!values) {
        return undefined;
    }
    return values.find((col) => Boolean(col.source.roles && col.source.roles[roleName]));
}

function toNumeric(value: powerbi.PrimitiveValue | undefined): number | null {
    if (value === null || value === undefined) {
        return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function sumColumn(column: DataViewValueColumn | undefined): number | null {
    if (!column || !column.values) {
        return null;
    }
    let total = 0;
    let found = false;
    for (const raw of column.values) {
        const num = toNumeric(raw);
        if (num !== null) {
            total += num;
            found = true;
        }
    }
    return found ? total : null;
}

export class Visual implements IVisual {
    private host: IVisualHost;
    private selectionManager: ISelectionManager;
    private events: IVisualEventService;
    private root: Root;
    private formattingSettings: VisualFormattingSettingsModel;
    private formattingSettingsService: FormattingSettingsService;
    private lastProps: RetailAnalyticsProps | null = null;
    private selectedKeys: Set<string> = new Set();

    constructor(options: VisualConstructorOptions) {
        this.host = options.host;
        this.selectionManager = options.host.createSelectionManager();
        this.events = options.host.eventService;
        this.formattingSettingsService = new FormattingSettingsService();
        this.formattingSettings = new VisualFormattingSettingsModel();

        const container = document.createElement("div");
        container.className = "rbi-mount";
        options.element.appendChild(container);
        this.root = createRoot(container);
    }

    private renderWithCurrentState(): void {
        if (!this.lastProps) {
            return;
        }
        this.root.render(
            React.createElement(RetailAnalyticsApp, {
                ...this.lastProps,
                selectedKeys: Array.from(this.selectedKeys)
            })
        );
    }

    private handleSelectItem = (item: BreakdownItem, multiSelect: boolean): void => {
        if (!item.selectionId) {
            return;
        }

        const alreadySelected = this.selectedKeys.has(item.key);
        if (multiSelect) {
            if (alreadySelected) {
                this.selectedKeys.delete(item.key);
            } else {
                this.selectedKeys.add(item.key);
            }
        } else if (alreadySelected && this.selectedKeys.size === 1) {
            this.selectedKeys.clear();
        } else {
            this.selectedKeys.clear();
            this.selectedKeys.add(item.key);
        }

        if (this.selectedKeys.size === 0) {
            void this.selectionManager.clear();
        } else {
            void this.selectionManager.select(item.selectionId, multiSelect);
        }

        this.renderWithCurrentState();
    };

    private handleClearSelection = (): void => {
        this.selectedKeys.clear();
        void this.selectionManager.clear();
        this.renderWithCurrentState();
    };

    public update(options: VisualUpdateOptions): void {
        this.events.renderingStarted(options);

        try {
            const dataView = options.dataViews?.[0];
            this.formattingSettings =
                this.formattingSettingsService.populateFormattingSettingsModel(
                    VisualFormattingSettingsModel,
                    dataView
                );

            const cfg = this.formattingSettings.visualSettingsCard;
            const categorical = dataView?.categorical;
            const categoryCol = categorical?.categories?.[0];
            const values = categorical?.values;

            const revenueCol = findValueColumnByRole(values, "revenue");
            const quantityCol = findValueColumnByRole(values, "quantity");
            const transactionsCol = findValueColumnByRole(values, "transactions");
            const cancelledCol = findValueColumnByRole(values, "cancelled");

            const totalRevenue = sumColumn(revenueCol);
            const totalQuantity = sumColumn(quantityCol);
            const totalTransactions = sumColumn(transactionsCol);
            const totalCancelled = sumColumn(cancelledCol);

            const items: BreakdownItem[] = [];
            if (
                categoryCol &&
                categoryCol.values.length > 0 &&
                (revenueCol || quantityCol || transactionsCol || cancelledCol)
            ) {
                const primaryTotal = totalRevenue ?? 0;
                const mapped = categoryCol.values.map((catValue, index) => {
                    const label =
                        catValue === null || catValue === undefined
                            ? "(Blank)"
                            : String(catValue);
                    const revenue = toNumeric(revenueCol?.values[index]) ?? 0;
                    const quantity = toNumeric(quantityCol?.values[index]);
                    const transactions = toNumeric(transactionsCol?.values[index]);
                    const cancelled = toNumeric(cancelledCol?.values[index]);
                    const netRevenue =
                        cancelled !== null ? revenue - cancelled : null;
                    const cancelRate =
                        cancelled !== null && revenue > 0 ? cancelled / revenue : null;
                    const aov =
                        transactions !== null && transactions > 0
                            ? revenue / transactions
                            : null;
                    const selectionId = this.host
                        .createSelectionIdBuilder()
                        .withCategory(categoryCol, index)
                        .createSelectionId();

                    return {
                        key: `${index}::${label}`,
                        label,
                        revenue,
                        quantity,
                        transactions,
                        cancelled,
                        netRevenue,
                        cancelRate,
                        aov,
                        share: primaryTotal > 0 ? revenue / primaryTotal : 0,
                        cumulativeShare: 0,
                        selectionId
                    };
                });

                mapped.sort((a, b) => b.revenue - a.revenue);

                let running = 0;
                for (const item of mapped) {
                    running += item.share;
                    item.cumulativeShare = Math.min(running, 1);
                }
                items.push(...mapped);
            }

            // Mantém somente chaves existentes após filtragem externa
            const validKeys = new Set(items.map((i) => i.key));
            for (const existing of Array.from(this.selectedKeys)) {
                if (!validKeys.has(existing)) {
                    this.selectedKeys.delete(existing);
                }
            }

            const rawDefaultPage = String(cfg.defaultPage.value?.value ?? "overview");
            const defaultPage: VisualPage =
                rawDefaultPage === "breakdown" ||
                rawDefaultPage === "pareto" ||
                rawDefaultPage === "insights"
                    ? rawDefaultPage
                    : "overview";

            this.lastProps = {
                title: cfg.title.value || "RetailBI Analytics",
                subtitle: cfg.subtitle.value || "Online Retail II",
                currencySymbol: cfg.currencySymbol.value || "£",
                accentColor: cfg.accentColor.value.value || "#1d4ed8",
                backgroundColor: cfg.backgroundColor.value.value || "#ffffff",
                topRows: Number(cfg.topRows.value) || 8,
                defaultPage,
                categoryLabel: categoryCol?.source.displayName ?? "",
                hasRevenue: Boolean(revenueCol),
                hasQuantity: Boolean(quantityCol),
                hasTransactions: Boolean(transactionsCol),
                hasCancelled: Boolean(cancelledCol),
                totalRevenue,
                totalQuantity,
                totalTransactions,
                totalCancelled,
                items,
                selectedKeys: Array.from(this.selectedKeys),
                onSelectItem: this.handleSelectItem,
                onClearSelection: this.handleClearSelection,
                width: options.viewport.width,
                height: options.viewport.height
            };

            this.renderWithCurrentState();
            this.events.renderingFinished(options);
        } catch (error) {
            this.events.renderingFailed(options, String(error));
        }
    }

    public getFormattingModel(): powerbi.visuals.FormattingModel {
        return this.formattingSettingsService.buildFormattingModel(
            this.formattingSettings
        );
    }

    public destroy(): void {
        this.root.unmount();
    }
}
