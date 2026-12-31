"""Fase 02 — Análise exploratória e Data Profiling do Online Retail II bruto."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_FILE = PROJECT_ROOT / "data" / "raw" / "online_retail_ii.csv"

NON_PRODUCT_CODES = {
    "POST",
    "D",
    "M",
    "BANK CHARGES",
    "PADS",
    "DOT",
    "CRUK",
    "C2",
    "ADJUST",
    "ADJUST2",
    "B",
    "S",
}


def _section(title: str) -> None:
    print(f"\n{'=' * 70}")
    print(title)
    print("=" * 70)


def profile_dataset(csv_path: Path = RAW_FILE) -> dict[str, Any]:
    """Executa o profiling detalhado do dataset bruto Online Retail II."""
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Arquivo bruto não encontrado: {csv_path}. "
            "Execute primeiro 'python src/extraction/extract.py'."
        )

    df = pd.read_csv(
        csv_path,
        dtype={"Invoice": "string", "StockCode": "string", "Description": "string", "Country": "string"},
        low_memory=False,
    )
    total_rows, total_cols = df.shape

    _section("1. VISÃO GERAL E QUALIDADE POR COLUNA")
    print(f"Arquivo: {csv_path}")
    print(f"Registros: {total_rows:,} | Colunas: {total_cols}")
    schema_df = pd.DataFrame(
        {
            "dtype": df.dtypes.astype(str),
            "non_null": df.notna().sum(),
            "null_count": df.isna().sum(),
            "null_pct": (df.isna().mean() * 100).round(2),
            "nunique": df.nunique(dropna=True),
        }
    )
    print(schema_df.to_string())

    _section("2. DUPLICIDADES")
    exact_dups = int(df.duplicated().sum())
    print(f"Linhas 100% duplicadas: {exact_dups:,} ({exact_dups / total_rows * 100:.2f}%)")

    _section("3. ANOMALIAS E REGRAS DE NEGÓCIO")
    invoice_str = df["Invoice"].fillna("").str.strip()
    cancelled_mask = invoice_str.str.startswith("C", na=False)
    adjust_inv_mask = invoice_str.str.startswith("A", na=False)
    qty_neg_mask = df["Quantity"] < 0
    qty_zero_mask = df["Quantity"] == 0
    price_neg_mask = df["Price"] < 0
    price_zero_mask = df["Price"] == 0
    null_customer_mask = df["Customer ID"].isna()
    null_desc_mask = df["Description"].isna() | (df["Description"].fillna("").str.strip() == "")

    stock_upper = df["StockCode"].fillna("").str.strip().str.upper()
    non_product_mask = (
        stock_upper.isin(NON_PRODUCT_CODES)
        | stock_upper.str.startswith("TEST", na=False)
        | stock_upper.str.startswith("GIFT_", na=False)
    )

    print(f"  - Invoices canceladas (prefixo 'C'):       {int(cancelled_mask.sum()):,}")
    print(f"  - Invoices de ajuste (prefixo 'A'):        {int(adjust_inv_mask.sum()):,}")
    print(f"  - Quantity < 0:                            {int(qty_neg_mask.sum()):,}")
    print(f"  - Quantity == 0:                           {int(qty_zero_mask.sum()):,}")
    print(f"  - Price < 0 (bad debt/ajustes):            {int(price_neg_mask.sum()):,}")
    print(f"  - Price == 0 (brindes/ajustes):            {int(price_zero_mask.sum()):,}")
    print(f"  - Customer ID nulo (guest checkout):       {int(null_customer_mask.sum()):,} ({null_customer_mask.mean() * 100:.2f}%)")
    print(f"  - Description nula/vazia:                  {int(null_desc_mask.sum()):,}")
    print(f"  - StockCodes não-produto (frete/taxa/etc): {int(non_product_mask.sum()):,}")

    # Checa sobreposição de códigos não-produto mais comuns
    print("\nTop 15 StockCodes não-produto encontrados:")
    print(stock_upper[non_product_mask].value_counts().head(15).to_string())

    _section("4. COBERTURA TEMPORAL")
    dates = pd.to_datetime(df["InvoiceDate"], errors="coerce")
    invalid_dates = int(dates.isna().sum())
    print(f"Datas inválidas: {invalid_dates}")
    print(f"Período: {dates.min()} até {dates.max()}")
    print(f"Dias distintos com transação: {dates.dt.normalize().nunique()}")
    print("\nRegistros por ano:")
    print(dates.dt.year.value_counts().sort_index().to_string())
    print("\nRegistros por ano-mês (extremos):")
    ym = dates.dt.to_period("M").value_counts().sort_index()
    print(ym.head(3).to_string())
    print("...")
    print(ym.tail(3).to_string())

    _section("5. PAÍSES E CLIENTES")
    print(f"Países únicos: {df['Country'].nunique()}")
    print("Top 10 países por linhas:")
    print(df["Country"].value_counts().head(10).to_string())

    cust_orders = df.loc[~null_customer_mask].groupby("Customer ID")["Invoice"].nunique()
    repeat_customers = int((cust_orders > 1).sum())
    print(f"\nClientes identificados únicos: {df['Customer ID'].nunique():,}")
    print(f"Clientes recorrentes (>1 pedido): {repeat_customers:,} ({repeat_customers / len(cust_orders) * 100:.1f}%)")
    print(f"Mediana de pedidos por cliente: {cust_orders.median():.1f} | Máximo: {cust_orders.max()}")

    _section("6. VERIFICAÇÃO DE GRANULARIDADE")
    # Verifica se mesmo StockCode tem múltiplas descrições
    desc_per_code = df.dropna(subset=["Description"]).groupby("StockCode")["Description"].nunique()
    multi_desc = int((desc_per_code > 1).sum())
    print(f"StockCodes com mais de 1 descrição diferente: {multi_desc:,}")

    # Verifica se mesmo Customer ID aparece em mais de 1 país
    countries_per_cust = df.dropna(subset=["Customer ID"]).groupby("Customer ID")["Country"].nunique()
    multi_country_cust = int((countries_per_cust > 1).sum())
    print(f"Customer IDs associados a mais de 1 país: {multi_country_cust:,}")

    return {
        "rows": total_rows,
        "columns": total_cols,
        "exact_duplicates": exact_dups,
        "cancelled_rows": int(cancelled_mask.sum()),
        "adjust_rows": int(adjust_inv_mask.sum()),
        "qty_neg": int(qty_neg_mask.sum()),
        "price_neg": int(price_neg_mask.sum()),
        "price_zero": int(price_zero_mask.sum()),
        "null_customer": int(null_customer_mask.sum()),
        "null_description": int(null_desc_mask.sum()),
        "non_product_rows": int(non_product_mask.sum()),
        "invalid_dates": invalid_dates,
        "unique_customers": int(df["Customer ID"].nunique()),
        "repeat_customers": repeat_customers,
        "multi_desc_codes": multi_desc,
        "multi_country_customers": multi_country_cust,
    }


def main() -> None:
    profile_dataset()


if __name__ == "__main__":
    main()
