# Fase 01 — Extração (Importação)

- **Script:** [`src/extraction/extract.py`](../src/extraction/extract.py)
- **Fonte:** [Online Retail II UCI — Kaggle](https://www.kaggle.com/datasets/mashlyn/online-retail-ii-uci) (`mashlyn/online-retail-ii-uci`)
- **Destino local:** `data/raw/online_retail_ii.csv` *(ignorado pelo `.gitignore`)*

## Objetivo

Baixar automaticamente o dataset bruto do Kaggle usando `kagglehub`, sem depender de caminhos absolutos nem subir arquivos grandes ao GitHub.

## Resultado obtido

| Métrica | Valor |
| --- | ---: |
| Tamanho do arquivo bruto | `90.46 MB` |
| Linhas brutas | `1,067,371` |
| Colunas | `8` (`Invoice`, `StockCode`, `Description`, `Quantity`, `InvoiceDate`, `Price`, `Customer ID`, `Country`) |

## Como executar

```powershell
python src/extraction/extract.py
# ou forçar novo download:
python src/extraction/extract.py --force
```
