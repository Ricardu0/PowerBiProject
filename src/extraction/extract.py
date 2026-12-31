"""Fase 01 — Extração do dataset Online Retail II (UCI) via KaggleHub.

Fonte: https://www.kaggle.com/datasets/mashlyn/online-retail-ii-uci
"""

from __future__ import annotations

import argparse
import shutil
from pathlib import Path

import kagglehub
import pandas as pd

DATASET_HANDLE = "mashlyn/online-retail-ii-uci"
PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "data" / "raw"
RAW_OUTPUT_FILE = RAW_DIR / "online_retail_ii.csv"


def extract(force_download: bool = False) -> Path:
    """Baixa o dataset Online Retail II do Kaggle e salva o CSV em ``data/raw/``."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    print("[FASE 01 - EXTRAÇÃO] Baixando Online Retail II via KaggleHub...")
    downloaded_dir = Path(
        kagglehub.dataset_download(DATASET_HANDLE, force_download=force_download)
    )

    csv_files = sorted(downloaded_dir.rglob("*.csv"))
    if not csv_files:
        raise FileNotFoundError(
            f"Nenhum arquivo CSV encontrado em '{downloaded_dir}'."
        )

    source_csv = csv_files[0]
    shutil.copy2(source_csv, RAW_OUTPUT_FILE)

    size_mb = RAW_OUTPUT_FILE.stat().st_size / (1024 * 1024)
    print(f"Arquivo original: {source_csv.name}")
    print(f"Salvo em: {RAW_OUTPUT_FILE} ({size_mb:.2f} MB)")

    df = pd.read_csv(RAW_OUTPUT_FILE, low_memory=False)
    print(f"Registros: {len(df):,} | Colunas: {len(df.columns)}")
    print(f"Colunas: {df.columns.tolist()}")
    print("\nAmostra:")
    print(df.head(5).to_string(index=False))

    return RAW_OUTPUT_FILE


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extrai o dataset Online Retail II do Kaggle para data/raw/."
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Ignora o cache local do KaggleHub e baixa novamente.",
    )
    args = parser.parse_args()
    extract(force_download=args.force)


if __name__ == "__main__":
    main()
