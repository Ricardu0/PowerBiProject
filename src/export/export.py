"""Fase 05 — Exportação do Star Schema validado para consumo no Power BI."""

from __future__ import annotations

from pathlib import Path

from src.transformation.transform import (
    RAW_FILE,
    TransformationResult,
    load_raw_data,
    transform_all,
)
from src.validation.validate import print_report, validate_star_schema

PROJECT_ROOT = Path(__file__).resolve().parents[2]
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"


def export_pipeline(
    raw_path: Path = RAW_FILE,
    output_dir: Path = PROCESSED_DIR,
) -> TransformationResult:
    """Executa transformação, validação estrita e exporta as 5 tabelas CSV."""
    print("[FASE 03 - TRANSFORMAÇÃO] Lendo dataset bruto e construindo Star Schema...")
    raw_df = load_raw_data(raw_path)
    result = transform_all(raw_df)

    print("\nResumo da auditoria de limpeza:")
    for key, value in result.audit.items():
        print(f"  - {key}: {value:,}")

    checks = validate_star_schema(result, strict=True)
    print_report(checks)

    output_dir.mkdir(parents=True, exist_ok=True)
    tables = {
        "fact_sales.csv": result.fact_sales,
        "fact_cancellations.csv": result.fact_cancellations,
        "dim_date.csv": result.dim_date,
        "dim_product.csv": result.dim_product,
        "dim_customer.csv": result.dim_customer,
    }

    print(f"\n[FASE 05 - EXPORTAÇÃO] Gravando CSVs em {output_dir}:")
    for filename, df in tables.items():
        target = output_dir / filename
        df.to_csv(target, index=False, encoding="utf-8", date_format="%Y-%m-%d")
        size_mb = target.stat().st_size / (1024 * 1024)
        print(
            f"  - {filename}: {len(df):,} linhas x {df.shape[1]} colunas "
            f"({size_mb:.2f} MB)"
        )

    return result


def main() -> None:
    export_pipeline()


if __name__ == "__main__":
    main()
