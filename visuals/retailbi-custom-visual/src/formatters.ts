export function formatCurrencyFull(value: number, symbol: string): string {
    return `${symbol}${value.toLocaleString("en-GB", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

export function formatCurrencyCompact(value: number, symbol: string): string {
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 1_000_000) {
        return `${sign}${symbol}${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 1_000) {
        return `${sign}${symbol}${(abs / 1_000).toFixed(1)}K`;
    }
    return `${sign}${symbol}${abs.toFixed(0)}`;
}

export function formatIntegerCompact(value: number): string {
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 1_000_000) {
        return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 100_000) {
        return `${sign}${(abs / 1_000).toFixed(1)}K`;
    }
    return `${sign}${Math.round(abs).toLocaleString("en-GB")}`;
}

export function formatInteger(value: number): string {
    return Math.round(value).toLocaleString("en-GB");
}

export function formatPercent(value: number, decimals = 1): string {
    return `${(value * 100).toFixed(decimals)}%`;
}
