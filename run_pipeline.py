"""Orquestrador ponta a ponta da pipeline RetailBI (Fases 01 a 05).

Uso:
    python run_pipeline.py          # roda Fases 02 a 05 usando o CSV bruto local
    python run_pipeline.py --extract  # inclui Fase 01 (download do Kaggle)
"""

from __future__ import annotations

import argparse

from src.analysis.profiling import profile_dataset
from src.export.export import export_pipeline
from src.extraction.extract import RAW_OUTPUT_FILE, extract


def main() -> None:
    parser = argparse.ArgumentParser(description="Executa a pipeline completa RetailBI.")
    parser.add_argument(
        "--extract",
        action="store_true",
        help="Executa novamente o download do Kaggle (Fase 01).",
    )
    parser.add_argument(
        "--skip-profile",
        action="store_true",
        help="Pula a impressão detalhada do profiling (Fase 02).",
    )
    args = parser.parse_args()

    if args.extract or not RAW_OUTPUT_FILE.exists():
        extract()

    if not args.skip_profile:
        print("\n[FASE 02 - DATA PROFILING]")
        profile_dataset(RAW_OUTPUT_FILE)

    export_pipeline(RAW_OUTPUT_FILE)
    print("\nPipeline concluída com sucesso! CSVs prontos em data/processed/.")


if __name__ == "__main__":
    main()
