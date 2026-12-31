"""Fase 03 — Limpeza, padronização e modelagem Star Schema (Online Retail II)."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_FILE = PROJECT_ROOT / "data" / "raw" / "online_retail_ii.csv"

GUEST_CUSTOMER_ID = "GUEST"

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

COLUMN_RENAME_MAP = {
    "Invoice": "invoice_no",
    "StockCode": "stock_code",
    "Description": "description",
    "Quantity": "quantity",
    "InvoiceDate": "invoice_datetime",
    "Price": "unit_price",
    "Customer ID": "customer_id",
    "Country": "country",
}


@dataclass(frozen=True)
class TransformationResult:
    fact_sales: pd.DataFrame
    fact_cancellations: pd.DataFrame
    dim_date: pd.DataFrame
    dim_product: pd.DataFrame
    dim_customer: pd.DataFrame
    audit: dict[str, int]


def load_raw_data(csv_path: Path = RAW_FILE) -> pd.DataFrame:
    """Lê o CSV bruto do dataset Online Retail II."""
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Arquivo bruto não encontrado: {csv_path}. "
            "Execute primeiro 'python src/extraction/extract.py'."
        )
    return pd.read_csv(
        csv_path,
        dtype={
            "Invoice": "string",
            "StockCode": "string",
            "Description": "string",
            "Country": "string",
        },
        low_memory=False,
    )


def _is_non_product_code(stock_code: pd.Series) -> pd.Series:
    upper = stock_code.fillna("").str.strip().str.upper()
    return (
        upper.isin(NON_PRODUCT_CODES)
        | upper.str.startswith("TEST", na=False)
        | upper.str.startswith("GIFT_", na=False)
    )


def _assign_rfm_segment(row: pd.Series) -> str:
    if bool(row["is_guest"]):
        return "Guest"
    r_score = int(row["r_score"])
    f_score = int(row["f_score"])
    m_score = int(row["m_score"])
    if int(row["frequency"]) == 1 and r_score >= 4:
        return "New / One-Time"
    if r_score >= 4 and f_score >= 4 and m_score >= 4:
        return "Champions"
    if f_score >= 4 and r_score >= 3:
        return "Loyal"
    if r_score >= 3 and (f_score >= 2 or m_score >= 3):
        return "Potential Loyal"
    if r_score <= 2 and f_score >= 3:
        return "At Risk"
    return "Hibernating"


def _score_series(series: pd.Series, ascending: bool = True) -> pd.Series:
    """Atribui score 1..5 robusto a empates via rank."""
    if len(series) < 5:
        return pd.Series([3] * len(series), index=series.index, dtype="int64")
    ranked = series.rank(method="first", ascending=ascending)
    return pd.qcut(ranked, q=5, labels=[1, 2, 3, 4, 5]).astype("int64")


def build_dim_date(fact_sales: pd.DataFrame, fact_cancellations: pd.DataFrame) -> pd.DataFrame:
    """Constrói tabela calendário contínua cobrindo o intervalo das transações."""
    all_dates = pd.concat(
        [fact_sales["date"], fact_cancellations["date"]],
        ignore_index=True,
    ).dropna()
    if all_dates.empty:
        raise ValueError("Não há datas válidas para construir dim_date.")

    min_date = all_dates.min().normalize()
    max_date = all_dates.max().normalize()
    calendar_dates = pd.date_range(start=min_date, end=max_date, freq="D")
    sales_dates = set(fact_sales["date"].dropna().dt.normalize())

    dim = pd.DataFrame({"date": calendar_dates})
    dim["date_key"] = dim["date"].dt.strftime("%Y%m%d").astype("int64")
    dim["year"] = dim["date"].dt.year.astype("int64")
    dim["quarter"] = dim["date"].dt.quarter.astype("int64")
    dim["quarter_label"] = "Q" + dim["quarter"].astype(str)
    dim["month"] = dim["date"].dt.month.astype("int64")
    dim["month_name"] = dim["date"].dt.strftime("%B")
    dim["month_short"] = dim["date"].dt.strftime("%b")
    dim["year_month"] = dim["date"].dt.strftime("%Y-%m")
    dim["year_month_sort"] = dim["date"].dt.strftime("%Y%m").astype("int64")
    dim["day"] = dim["date"].dt.day.astype("int64")
    dim["day_of_week"] = (dim["date"].dt.day_of_week + 1).astype("int64")  # 1=Mon..7=Sun
    dim["day_name"] = dim["date"].dt.strftime("%A")
    dim["is_weekend"] = dim["day_of_week"].isin([6, 7])

    month_starts = dim["date"].dt.to_period("M").dt.to_timestamp()
    month_ends = dim["date"].dt.to_period("M").dt.to_timestamp(how="end").dt.normalize()
    dim["is_partial_month"] = (month_starts < min_date) | (month_ends > max_date)
    dim["has_sales"] = dim["date"].isin(sales_dates)
    return dim


def build_dim_product(all_lines: pd.DataFrame) -> pd.DataFrame:
    """Constrói dim_product com 1 registro único por ``stock_code``."""
    desc_clean = (
        all_lines[["stock_code", "description", "unit_price"]]
        .copy()
    )
    desc_clean["description"] = (
        desc_clean["description"]
        .fillna("")
        .astype("string")
        .str.replace(r"\s+", " ", regex=True)
        .str.strip()
    )

    # Seleciona a descrição mais frequente não vazia por stock_code
    valid_desc = desc_clean[desc_clean["description"] != ""]
    top_desc = (
        valid_desc.groupby(["stock_code", "description"])
        .size()
        .reset_index(name="freq")
        .sort_values(["stock_code", "freq", "description"], ascending=[True, False, True])
        .drop_duplicates(subset=["stock_code"], keep="first")[["stock_code", "description"]]
    )

    avg_price = (
        desc_clean.groupby("stock_code", as_index=False)["unit_price"]
        .mean()
        .rename(columns={"unit_price": "avg_unit_price"})
    )
    avg_price["avg_unit_price"] = avg_price["avg_unit_price"].round(2)

    all_codes = pd.DataFrame({"stock_code": sorted(all_lines["stock_code"].unique())})
    dim = (
        all_codes
        .merge(top_desc, on="stock_code", how="left")
        .merge(avg_price, on="stock_code", how="left")
    )
    dim["description"] = dim["description"].fillna("UNKNOWN PRODUCT").astype("string")
    dim["has_description"] = dim["description"] != "UNKNOWN PRODUCT"
    return dim[["stock_code", "description", "avg_unit_price", "has_description"]]


def build_dim_customer(fact_sales: pd.DataFrame) -> pd.DataFrame:
    """Constrói dim_customer com métricas e segmentação RFM + registro GUEST."""
    reference_date = fact_sales["date"].max().normalize()

    identified = fact_sales[~fact_sales["is_guest"]].copy()
    if not identified.empty:
        # País principal por frequência de linhas
        primary_country = (
            identified.groupby(["customer_id", "country"])
            .size()
            .reset_index(name="freq")
            .sort_values(["customer_id", "freq", "country"], ascending=[True, False, True])
            .drop_duplicates(subset=["customer_id"], keep="first")[["customer_id", "country"]]
            .rename(columns={"country": "primary_country"})
        )

        agg = identified.groupby("customer_id", as_index=False).agg(
            first_purchase_date=("date", "min"),
            last_purchase_date=("date", "max"),
            frequency=("invoice_no", "nunique"),
            monetary=("total_amount", "sum"),
        )
        agg = agg.merge(primary_country, on="customer_id", how="left")
        agg["monetary"] = agg["monetary"].round(2)
        agg["avg_order_value"] = (agg["monetary"] / agg["frequency"]).round(2)
        agg["recency_days"] = (reference_date - agg["last_purchase_date"]).dt.days.astype("int64")
        agg["is_guest"] = False
        agg["is_repeat_customer"] = agg["frequency"] > 1
        agg["r_score"] = _score_series(agg["recency_days"], ascending=False)
        agg["f_score"] = _score_series(agg["frequency"], ascending=True)
        agg["m_score"] = _score_series(agg["monetary"], ascending=True)
        agg["rfm_segment"] = agg.apply(_assign_rfm_segment, axis=1)
    else:
        agg = pd.DataFrame(
            columns=[
                "customer_id",
                "primary_country",
                "first_purchase_date",
                "last_purchase_date",
                "recency_days",
                "frequency",
                "monetary",
                "avg_order_value",
                "is_guest",
                "is_repeat_customer",
                "r_score",
                "f_score",
                "m_score",
                "rfm_segment",
            ]
        )

    # Inclui linha GUEST se houver compras sem Customer ID (garante integridade referencial)
    guest_rows = fact_sales[fact_sales["is_guest"]]
    if not guest_rows.empty:
        guest_monetary = round(float(guest_rows["total_amount"].sum()), 2)
        guest_freq = int(guest_rows["invoice_no"].nunique())
        guest_last = guest_rows["date"].max().normalize()
        guest_df = pd.DataFrame(
            [
                {
                    "customer_id": GUEST_CUSTOMER_ID,
                    "primary_country": "Mixed / Unknown",
                    "first_purchase_date": guest_rows["date"].min().normalize(),
                    "last_purchase_date": guest_last,
                    "recency_days": int((reference_date - guest_last).days),
                    "frequency": guest_freq,
                    "monetary": guest_monetary,
                    "avg_order_value": round(guest_monetary / guest_freq, 2) if guest_freq else 0.0,
                    "is_guest": True,
                    "is_repeat_customer": False,
                    "r_score": 0,
                    "f_score": 0,
                    "m_score": 0,
                    "rfm_segment": "Guest",
                }
            ]
        )
        dim = pd.concat([agg, guest_df], ignore_index=True)
    else:
        dim = agg

    cols = [
        "customer_id",
        "is_guest",
        "primary_country",
        "first_purchase_date",
        "last_purchase_date",
        "recency_days",
        "frequency",
        "monetary",
        "avg_order_value",
        "is_repeat_customer",
        "r_score",
        "f_score",
        "m_score",
        "rfm_segment",
    ]
    return dim[cols].sort_values("customer_id").reset_index(drop=True)


def transform_all(raw_df: pd.DataFrame) -> TransformationResult:
    """Executa toda a limpeza e constrói o Star Schema completo."""
    audit: dict[str, int] = {"raw_rows": int(len(raw_df))}

    df = raw_df.copy()
    df.columns = [c.strip() for c in df.columns]
    missing = set(COLUMN_RENAME_MAP) - set(df.columns)
    if missing:
        raise ValueError(f"Colunas ausentes no dataset bruto: {sorted(missing)}")
    df = df.rename(columns=COLUMN_RENAME_MAP)

    # 1. Remove linhas 100% duplicadas
    before_dedup = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    audit["duplicates_removed"] = before_dedup - len(df)

    # 2. Limpeza de textos e tipagem
    df["invoice_no"] = df["invoice_no"].astype("string").str.strip()
    df["stock_code"] = df["stock_code"].astype("string").str.strip().str.upper()
    df["description"] = df["description"].astype("string").str.strip()
    df["country"] = df["country"].astype("string").str.strip()
    df["invoice_datetime"] = pd.to_datetime(df["invoice_datetime"], errors="coerce")
    df["date"] = df["invoice_datetime"].dt.normalize()
    df["invoice_hour"] = df["invoice_datetime"].dt.hour.astype("int64")
    df["quantity"] = pd.to_numeric(df["quantity"], errors="raise").astype("int64")
    df["unit_price"] = pd.to_numeric(df["unit_price"], errors="raise").round(2).astype("float64")

    # Padroniza Customer ID (remove ".0" de float) e preenche nulos como GUEST
    cust_num = pd.to_numeric(df["customer_id"], errors="coerce")
    df["is_guest"] = cust_num.isna()
    df["customer_id"] = (
        cust_num.astype("Int64").astype("string").fillna(GUEST_CUSTOMER_ID)
    )

    # Remove datas inválidas se houver
    invalid_date_mask = df["invoice_datetime"].isna()
    audit["invalid_dates_removed"] = int(invalid_date_mask.sum())
    df = df.loc[~invalid_date_mask].copy()

    # 3. Calcula total_amount exato por linha
    df["total_amount"] = (df["quantity"] * df["unit_price"]).round(2)

    # 4. Separa cancelamentos (prefixo 'C') de vendas válidas e ajustes
    is_cancelled = df["invoice_no"].str.startswith("C", na=False)
    is_non_product = _is_non_product_code(df["stock_code"])
    is_adjust_invoice = df["invoice_no"].str.startswith("A", na=False)

    # Cancelamentos de produtos reais com preço positivo e quantidade negativa
    cancel_mask = is_cancelled & (~is_non_product) & (df["quantity"] < 0) & (df["unit_price"] > 0)
    fact_cancellations = df.loc[
        cancel_mask,
        [
            "invoice_no",
            "date",
            "invoice_hour",
            "customer_id",
            "stock_code",
            "country",
            "quantity",
            "unit_price",
            "total_amount",
            "is_guest",
        ],
    ].copy()
    fact_cancellations["abs_quantity"] = fact_cancellations["quantity"].abs()
    fact_cancellations["abs_amount"] = fact_cancellations["total_amount"].abs()
    fact_cancellations = fact_cancellations.reset_index(drop=True)
    audit["cancellations_routed"] = int(len(fact_cancellations))

    # Vendas válidas: não cancelada, não ajuste, produto real, quantity > 0, unit_price > 0
    non_cancel = df.loc[~is_cancelled].copy()
    audit["cancelled_other_removed"] = int((is_cancelled & ~cancel_mask).sum())
    audit["adjust_invoices_removed"] = int(is_adjust_invoice.loc[~is_cancelled].sum())
    audit["non_product_removed"] = int(_is_non_product_code(non_cancel["stock_code"]).sum())
    audit["non_positive_qty_removed"] = int(
        (non_cancel["quantity"] <= 0).sum()
    )
    audit["non_positive_price_removed"] = int(
        (non_cancel["unit_price"] <= 0).sum()
    )

    valid_sales_mask = (
        (~non_cancel["invoice_no"].str.startswith("A", na=False))
        & (~_is_non_product_code(non_cancel["stock_code"]))
        & (non_cancel["quantity"] > 0)
        & (non_cancel["unit_price"] > 0)
    )
    fact_sales = non_cancel.loc[
        valid_sales_mask,
        [
            "invoice_no",
            "date",
            "invoice_hour",
            "customer_id",
            "stock_code",
            "country",
            "quantity",
            "unit_price",
            "total_amount",
            "is_guest",
        ],
    ].reset_index(drop=True)
    audit["fact_sales_rows"] = int(len(fact_sales))
    audit["guest_sales_rows"] = int(fact_sales["is_guest"].sum())
    audit["identified_sales_rows"] = int((~fact_sales["is_guest"]).sum())

    # 5. Constrói dimensões a partir dos dados limpos (100% integridade referencial)
    product_source = pd.concat(
        [
            df.loc[valid_sales_mask.reindex(df.index, fill_value=False), ["stock_code", "description", "unit_price"]],
            df.loc[cancel_mask, ["stock_code", "description", "unit_price"]],
        ],
        ignore_index=True,
    )
    dim_product = build_dim_product(product_source)
    dim_customer = build_dim_customer(fact_sales)
    dim_date = build_dim_date(fact_sales, fact_cancellations)

    audit["dim_date_rows"] = int(len(dim_date))
    audit["dim_product_rows"] = int(len(dim_product))
    audit["dim_customer_rows"] = int(len(dim_customer))

    return TransformationResult(
        fact_sales=fact_sales,
        fact_cancellations=fact_cancellations,
        dim_date=dim_date,
        dim_product=dim_product,
        dim_customer=dim_customer,
        audit=audit,
    )
