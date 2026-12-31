# RetailBI (`PowerBiProject`) — Online Retail II (1M+ rows)

Projeto de portfólio de **Engenharia de Dados & Business Intelligence** construído de ponta a ponta sobre o dataset real **[Online Retail II (UCI)](https://www.kaggle.com/datasets/mashlyn/online-retail-ii-uci)** (`1,067,371` registros de varejo online no Reino Unido, 2009–2011), com **Star Schema validado**, **segmentação RFM**, **Power BI** e **visual personalizado em React (`.pbiviz`)**.

---

## Navegação por Fases (Portfólio)

| Fase | Descrição | Documentação | Código |
| --- | --- | --- | --- |
| **01 — Extração** | Download automatizado do Kaggle (`90.46 MB`, `1.06M` linhas) | [`docs/01_extraction.md`](docs/01_extraction.md) | [`src/extraction/extract.py`](src/extraction/extract.py) |
| **02 — Exploração** | Data profiling completo (duplicatas, cancelamentos, guests, códigos não-produto) | [`docs/02_exploration_profiling.md`](docs/02_exploration_profiling.md) | [`src/analysis/profiling.py`](src/analysis/profiling.py) |
| **03 — Transformação** | Limpeza auditada e construção do **Star Schema** + **RFM** | [`docs/03_cleaning_transformation.md`](docs/03_cleaning_transformation.md) | [`src/transformation/transform.py`](src/transformation/transform.py) |
| **04 — Qualidade** | Gate com **21 regras de Data Quality** + testes `pytest` | [`docs/04_data_quality_validation.md`](docs/04_data_quality_validation.md) | [`src/validation/validate.py`](src/validation/validate.py) |
| **05 — Modelagem & BI** | Exportação de 5 CSVs, relacionamentos `1:*`, DAX e Power BI | [`docs/05_modeling_and_powerbi.md`](docs/05_modeling_and_powerbi.md) | [`src/export/export.py`](src/export/export.py) |
| **06 — Visual React** | Componente customizado com Power BI Visuals SDK + React 18 (`.pbiviz`) | [`powerbi/report/setup_guide.md`](powerbi/report/setup_guide.md) | [`visuals/retailbi-custom-visual/`](visuals/retailbi-custom-visual/) |

---

## Principais Números

| Indicador | Valor |
| --- | ---: |
| Registros brutos (`data/raw/`) | `1,067,371` |
| Duplicatas exatas removidas | `34,335` (`3.22%`) |
| Vendas válidas (`fact_sales.csv`) | `1,003,343` |
| Cancelamentos roteados (`fact_cancellations.csv`) | `17,947` |
| Produtos únicos (`dim_product.csv`) | `4,739` |
| Clientes únicos (`dim_customer.csv`) | `5,853` *(5,852 + `GUEST`)* |
| Calendário contínuo (`dim_date.csv`) | `739` dias (`2009-12-01` → `2011-12-09`) |
| Receita bruta (`Gross Revenue`) | `£19,664,329.42` |
| Valor cancelado (`Cancelled Value`) | `£958,414.27` |
| Receita líquida (`Net Revenue`) | `£18,705,915.15` |
| Clientes `Champions` (Pareto RFM) | `1,279` clientes → **`£11.61M`** (`68%` da receita identificada) |

---

## Arquitetura do Star Schema

```mermaid
flowchart LR
    dim_date["dim_date (739)"] -->|1 : *| fact_sales["fact_sales (1,003,343)"]
    dim_date -->|1 : *| fact_cancellations["fact_cancellations (17,947)"]
    dim_product["dim_product (4,739)"] -->|1 : *| fact_sales
    dim_product -->|1 : *| fact_cancellations
    dim_customer["dim_customer (5,853)"] -->|1 : *| fact_sales
```

---

## Estrutura do Repositório

```text
PowerBiProject/
├── docs/                           # Documentação detalhada por fase (01 a 05)
├── data/
│   ├── raw/                        # CSV bruto do Kaggle (ignorado no Git)
│   └── processed/                  # 5 CSVs do Star Schema (ignorado no Git)
├── src/
│   ├── extraction/extract.py       # Fase 01 — KaggleHub
│   ├── analysis/profiling.py       # Fase 02 — Data Profiling
│   ├── transformation/transform.py # Fase 03 — Limpeza + Star Schema + RFM
│   ├── validation/validate.py      # Fase 04 — 21 regras de Data Quality
│   └── export/export.py            # Fase 05 — Exportação CSV validada
├── powerbi/
│   ├── measures/dax_measures.md    # Medidas DAX e referência numérica
│   ├── report/setup_guide.md       # Guia de montagem e validação no Power BI
│   └── html/
├── visuals/
│   └── retailbi-custom-visual/     # Visual personalizado React 18 (pbiviz)
├── tests/test_pipeline.py          # Testes unitários e ponta a ponta (pytest)
├── run_pipeline.py                 # Orquestrador completo (Fases 01 a 05)
├── requirements.txt
└── README.md
```

---

## Como Reproduzir

```powershell
# 1. Ambiente virtual
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2. Rodar pipeline completa (baixa do Kaggle + profiling + ETL + QA + exportação)
python run_pipeline.py --extract

# 3. Rodar testes automatizados
python -m pytest -v

# 4. Recompilar visual React (.pbiviz)
cd visuals/retailbi-custom-visual
npm install
npm run package
```
