# Fase 03 — Limpeza e Transformação (Star Schema)

- **Script:** [`src/transformation/transform.py`](../src/transformation/transform.py)

## Auditoria da transformação (antes → depois)

| Etapa | Registros |
| --- | ---: |
| Linhas brutas | `1,067,371` |
| Duplicatas exatas removidas | `-34,335` |
| Datas inválidas removidas | `0` |
| Cancelamentos válidos roteados para `fact_cancellations` | `17,947` |
| Outros registros cancelados (taxas/ajustes) removidos | `-1,157` |
| Invoices de ajuste (`A`) removidas | `-6` |
| Códigos não-produto removidos (vendas) | `-4,625` |
| `Quantity <= 0` removidos (vendas não-`C`) | `-3,393` |
| `Price <= 0` removidos (vendas não-`C`) | `-6,037` |
| **Saída final `fact_sales`** | **`1,003,343`** (`776,579` identificados + `226,764` guest) |

## Tabelas geradas

- **`fact_sales`** (`1,003,343 × 10`): vendas concluídas de produtos reais (`invoice_no`, `date`, `invoice_hour`, `customer_id`, `stock_code`, `country`, `quantity`, `unit_price`, `total_amount`, `is_guest`).
- **`fact_cancellations`** (`17,947 × 12`): cancelamentos/devoluções de produtos (`abs_quantity` e `abs_amount` prontos para análise de taxa de devolução).
- **`dim_date`** (`739 × 16`): calendário diário contínuo com `date_key`, `year`, `quarter_label`, `month_name`, `year_month`, `day_of_week`, `is_weekend`, `is_partial_month` e `has_sales`.
- **`dim_product`** (`4,739 × 4`): 1 linha por `stock_code` com descrição canônica e `avg_unit_price`.
- **`dim_customer`** (`5,853 × 14`): clientes identificados com métricas e **segmentação RFM** (`Champions`, `Loyal`, `Potential Loyal`, `At Risk`, `Hibernating`, `New / One-Time`) + registro `GUEST`.

## Insight de negócio (Pareto RFM)

| Segmento | Clientes | Receita bruta (`£`) |
| --- | ---: | ---: |
| `Champions` | `1,279` | `11,606,444.12` |
| `Guest` | `1` *(anônimos)* | `2,595,746.70` |
| `Loyal` | `702` | `1,833,534.08` |
| `At Risk` | `830` | `1,597,428.51` |
| `Potential Loyal` | `1,130` | `1,288,916.41` |
| `Hibernating` | `1,674` | `663,193.75` |
| `New / One-Time` | `237` | `79,065.85` |
