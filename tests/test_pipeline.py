"""Testes automatizados da pipeline Star Schema (Online Retail II)."""

from __future__ import annotations

import pandas as pd
import pytest

from src.transformation.transform import (
    GUEST_CUSTOMER_ID,
    RAW_FILE,
    load_raw_data,
    transform_all,
)
from src.validation.validate import validate_star_schema


def _sample_raw_df() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "Invoice": [
                "500001",
                "500001",  # duplicate exact row
                "500002",
                "500003",  # guest checkout
                "C500004",  # valid cancellation
                "500005",  # non-product postage
                "500006",  # zero price freebie
                "A500007",  # adjustment invoice
            ],
            "StockCode": [
                "10001",
                "10001",
                "10002",
                "10001",
                "10001",
                "POST",
                "10002",
                "B",
            ],
            "Description": [
                "RED MUG",
                "RED MUG",
                "BLUE PLATE",
                "RED MUG ",
                "RED MUG",
                "POSTAGE",
                "BLUE PLATE",
                "Adjust bad debt",
            ],
            "Quantity": [2, 2, 5, 1, -1, 1, 1, 1],
            "InvoiceDate": [
                "2010-12-01 09:15:00",
                "2010-12-01 09:15:00",
                "2010-12-03 14:30:00",
                "2010-12-03 16:00:00",
                "2010-12-04 10:00:00",
                "2010-12-01 09:20:00",
                "2010-12-02 11:00:00",
                "2010-12-05 12:00:00",
            ],
            "Price": [10.0, 10.0, 4.0, 10.0, 10.0, 18.0, 0.0, -50.0],
            "Customer ID": [12345.0, 12345.0, 12346.0, None, 12345.0, 12345.0, 12346.0, None],
            "Country": [
                "United Kingdom",
                "United Kingdom",
                "Germany",
                "France",
                "United Kingdom",
                "United Kingdom",
                "Germany",
                "United Kingdom",
            ],
        }
    )


def test_transform_all_cleans_duplicates_and_routes_cancellations() -> None:
    result = transform_all(_sample_raw_df())

    assert result.audit["duplicates_removed"] == 1
    assert len(result.fact_sales) == 3  # 500001, 500002, 500003(guest)
    assert len(result.fact_cancellations) == 1  # C500004
    assert result.fact_cancellations.loc[0, "abs_quantity"] == 1
    assert result.fact_cancellations.loc[0, "abs_amount"] == 10.0

    # Guest checkout preserved with canonical key
    assert GUEST_CUSTOMER_ID in set(result.fact_sales["customer_id"])
    assert GUEST_CUSTOMER_ID in set(result.dim_customer["customer_id"])

    # Non-product & zero-price filtered from fact_sales
    assert "POST" not in set(result.fact_sales["stock_code"])
    assert (result.fact_sales["unit_price"] > 0).all()

    # Continuous calendar Dec 1..Dec 4 (4 days, Dec 2 has no sales)
    assert len(result.dim_date) == 4
    assert result.dim_date["has_sales"].tolist() == [True, False, True, False]

    checks = validate_star_schema(result, strict=True)
    assert all(c.passed for c in checks)


def test_validate_detects_financial_mismatch_and_orphan_customer() -> None:
    result = transform_all(_sample_raw_df())
    result.fact_sales.loc[0, "total_amount"] = 9999.0
    result.fact_sales.loc[1, "customer_id"] = "MISSING_CUST"

    checks = {c.name: c for c in validate_star_schema(result, strict=False)}
    assert not checks["financial_integrity"].passed
    assert not checks["fact_sales_to_dim_customer"].passed


@pytest.mark.skipif(not RAW_FILE.exists(), reason="Raw dataset not extracted locally")
def test_end_to_end_online_retail_ii_star_schema() -> None:
    raw_df = load_raw_data(RAW_FILE)
    result = transform_all(raw_df)
    checks = validate_star_schema(result, strict=True)

    assert all(c.passed for c in checks)
    assert len(result.fact_sales) > 700_000
    assert len(result.fact_cancellations) > 15_000
    assert len(result.dim_date) == 739  # 2009-12-01..2011-12-09
    assert len(result.dim_product) > 4_000
    assert len(result.dim_customer) > 5_000
