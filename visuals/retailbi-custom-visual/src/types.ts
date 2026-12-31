import powerbi from "powerbi-visuals-api";

export type VisualPage = "overview" | "breakdown" | "pareto" | "insights";

export interface BreakdownItem {
    key: string;
    label: string;
    revenue: number;
    quantity: number | null;
    transactions: number | null;
    cancelled: number | null;
    netRevenue: number | null;
    cancelRate: number | null;
    aov: number | null;
    share: number;
    cumulativeShare: number;
    selectionId?: powerbi.visuals.ISelectionId;
}

export interface RetailAnalyticsProps {
    title: string;
    subtitle: string;
    currencySymbol: string;
    accentColor: string;
    backgroundColor: string;
    topRows: number;
    defaultPage: VisualPage;
    categoryLabel: string;
    hasRevenue: boolean;
    hasQuantity: boolean;
    hasTransactions: boolean;
    hasCancelled: boolean;
    totalRevenue: number | null;
    totalQuantity: number | null;
    totalTransactions: number | null;
    totalCancelled: number | null;
    items: BreakdownItem[];
    selectedKeys: string[];
    onSelectItem: (item: BreakdownItem, multiSelect: boolean) => void;
    onClearSelection: () => void;
    width: number;
    height: number;
}
