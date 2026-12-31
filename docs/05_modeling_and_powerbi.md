# Fase 05 — Modelagem Analítica e Power BI

- **Exportação:** [`src/export/export.py`](../src/export/export.py)
- **Medidas DAX:** [`powerbi/measures/dax_measures.md`](../powerbi/measures/dax_measures.md)
- **Guia de montagem:** [`powerbi/report/setup_guide.md`](../powerbi/report/setup_guide.md)
- **Visual personalizado React:** `visuals/retailbi-custom-visual/`

## Arquitetura Star Schema

```mermaid
flowchart LR
    dim_date["dim_date (739)"] -->|1 : *| fact_sales["fact_sales (1,003,343)"]
    dim_date -->|1 : *| fact_cancellations["fact_cancellations (17,947)"]
    dim_product["dim_product (4,739)"] -->|1 : *| fact_sales
    dim_product -->|1 : *| fact_cancellations
    dim_customer["dim_customer (5,853)"] -->|1 : *| fact_sales
```

## Sugestão de páginas para o dashboard

1. **Executive Overview:** KPIs (Gross, Cancelled, Net Revenue, Orders, Units), tendência mensal (filtrando `is_partial_month = FALSE`), mapa/top países + **RetailBI KPI Overview (`.pbiviz` React)** quebrando por `country` ou `rfm_segment`.
2. **Customers & RFM:** matriz Recency × Frequency, distribuição de segmentos RFM (`Champions` = 68% da receita identificada), receita `Identified` vs `Guest`.
3. **Products & Cancellations:** Top 20 produtos, taxa de cancelamento por mês/país/SKU usando `fact_cancellations`.
4. **Data Quality & Pipeline Audit:** resumo visual das regras e volumes (1.067M brutos → 1.003M vendas válidas + 17.9k cancelamentos).
