"""Fase 04 — Regras automatizadas de qualidade e integridade do Star Schema."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from src.transformation.transform import TransformationResult


@dataclass(frozen=True)
class CheckResult:
    table: str
    name: str
    passed: bool
    detail: str


def validate_star_schema(result: TransformationResult, strict: bool = True) -> list[CheckResult]:
    """Valida todas as fatos, dimensões e chaves referenciais do Star Schema."""
    checks: list[CheckResult] = []
    fs = result.fact_sales
    fc = result.fact_cancellations
    dd = result.dim_date
    dp = result.dim_product
    dc = result.dim_customer

    # --- fact_sales ---
    checks.append(CheckResult("fact_sales", "non_empty", len(fs) > 0, f"rows={len(fs):,}"))
    checks.append(
        CheckResult(
            "fact_sales",
            "no_nulls",
            int(fs.isna().sum().sum()) == 0,
            f"nulls={int(fs.isna().sum().sum())}",
        )
    )
    checks.append(
        CheckResult(
            "fact_sales",
            "positive_measures",
            bool((fs["quantity"] > 0).all() and (fs["unit_price"] > 0).all() and (fs["total_amount"] > 0).all()),
            "qty>0, price>0, total>0",
        )
    )
    expected_total = (fs["quantity"] * fs["unit_price"]).round(2)
    mismatches = int((~np.isclose(fs["total_amount"], expected_total, atol=1e-9)).sum())
    checks.append(
        CheckResult("fact_sales", "financial_integrity", mismatches == 0, f"mismatches={mismatches}")
    )
    checks.append(
        CheckResult(
            "fact_sales",
            "no_cancelled_invoices",
            int(fs["invoice_no"].str.startswith("C", na=False).sum()) == 0,
            "prefix 'C' absent",
        )
    )
    checks.append(
        CheckResult(
            "fact_sales",
            "valid_hours",
            bool(fs["invoice_hour"].between(0, 23).all()),
            f"min={fs['invoice_hour'].min()}, max={fs['invoice_hour'].max()}",
        )
    )

    # --- fact_cancellations ---
    checks.append(CheckResult("fact_cancellations", "non_empty", len(fc) > 0, f"rows={len(fc):,}"))
    checks.append(
        CheckResult(
            "fact_cancellations",
            "all_negative_qty_prefix_c",
            bool(fc["invoice_no"].str.startswith("C", na=False).all() and (fc["quantity"] < 0).all()),
            "prefix 'C' and qty<0",
        )
    )
    checks.append(
        CheckResult(
            "fact_cancellations",
            "no_nulls",
            int(fc.isna().sum().sum()) == 0,
            f"nulls={int(fc.isna().sum().sum())}",
        )
    )

    # --- dim_date ---
    dates = pd.to_datetime(dd["date"]).sort_values().reset_index(drop=True)
    dup_dates = int(dates.duplicated().sum())
    diffs = dates.diff().dropna().dt.days
    continuous = bool((diffs == 1).all()) if len(diffs) > 0 else True
    checks.append(CheckResult("dim_date", "unique_dates", dup_dates == 0, f"duplicates={dup_dates}"))
    checks.append(
        CheckResult(
            "dim_date",
            "continuous_calendar",
            continuous,
            f"{dates.min().date()}..{dates.max().date()} ({len(dates)} days)",
        )
    )
    checks.append(
        CheckResult(
            "dim_date",
            "no_nulls",
            int(dd.isna().sum().sum()) == 0,
            f"nulls={int(dd.isna().sum().sum())}",
        )
    )

    # --- dim_product ---
    dup_sku = int(dp["stock_code"].duplicated().sum())
    checks.append(CheckResult("dim_product", "unique_stock_code", dup_sku == 0, f"duplicates={dup_sku}"))
    checks.append(
        CheckResult(
            "dim_product",
            "no_nulls",
            int(dp.isna().sum().sum()) == 0,
            f"nulls={int(dp.isna().sum().sum())}",
        )
    )

    # --- dim_customer ---
    dup_cust = int(dc["customer_id"].duplicated().sum())
    checks.append(CheckResult("dim_customer", "unique_customer_id", dup_cust == 0, f"duplicates={dup_cust}"))
    checks.append(
        CheckResult(
            "dim_customer",
            "no_nulls",
            int(dc.isna().sum().sum()) == 0,
            f"nulls={int(dc.isna().sum().sum())}",
        )
    )
    checks.append(
        CheckResult(
            "dim_customer",
            "rfm_segments_populated",
            bool((dc["rfm_segment"].str.strip() != "").all()),
            f"segments={sorted(dc['rfm_segment'].unique().tolist())}",
        )
    )

    # --- Referential integrity (Star Schema joins) ---
    dd_dates = set(dates.dt.normalize())
    orphan_sales_dates = len(set(fs["date"].dt.normalize()) - dd_dates)
    orphan_cancel_dates = len(set(fc["date"].dt.normalize()) - dd_dates)
    checks.append(
        CheckResult(
            "referential_integrity",
            "fact_sales_to_dim_date",
            orphan_sales_dates == 0,
            f"orphans={orphan_sales_dates}",
        )
    )
    checks.append(
        CheckResult(
            "referential_integrity",
            "fact_cancellations_to_dim_date",
            orphan_cancel_dates == 0,
            f"orphans={orphan_cancel_dates}",
        )
    )

    dp_codes = set(dp["stock_code"])
    orphan_sales_sku = len(set(fs["stock_code"]) - dp_codes)
    orphan_cancel_sku = len(set(fc["stock_code"]) - dp_codes)
    checks.append(
        CheckResult(
            "referential_integrity",
            "facts_to_dim_product",
            orphan_sales_sku == 0 and orphan_cancel_sku == 0,
            f"sales_orphans={orphan_sales_sku}, cancel_orphans={orphan_cancel_sku}",
        )
    )

    dc_ids = set(dc["customer_id"])
    orphan_sales_cust = len(set(fs["customer_id"]) - dc_ids)
    checks.append(
        CheckResult(
            "referential_integrity",
            "fact_sales_to_dim_customer",
            orphan_sales_cust == 0,
            f"orphans={orphan_sales_cust}",
        )
    )

    failed = [c for c in checks if not c.passed]
    if strict and failed:
        summary = "\n".join(f"  - [{c.table}] {c.name}: {c.detail}" for c in failed)
        raise ValueError(f"Validação do Star Schema falhou ({len(failed)} regra(s)):\n{summary}")

    return checks


def print_report(checks: list[CheckResult]) -> None:
    passed = sum(1 for c in checks if c.passed)
    print(f"\n[FASE 04 - DATA QUALITY] {passed}/{len(checks)} regras aprovadas")
    for c in checks:
        tag = "PASS" if c.passed else "FAIL"
        print(f"  [{tag}] {c.table}.{c.name} ({c.detail})")
