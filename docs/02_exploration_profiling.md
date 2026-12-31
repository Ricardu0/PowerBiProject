# Fase 02 — Exploração e Data Profiling

- **Script:** [`src/analysis/profiling.py`](../src/analysis/profiling.py)

## Objetivo

Investigar a qualidade real do dataset **antes** de aplicar qualquer transformação, evitando decisões cegas ou perda silenciosa de dados.

## Principais achados (`1,067,371` linhas)

| Problema / Característica | Volume | % do bruto | Decisão tomada na Fase 03 |
| --- | ---: | ---: | --- |
| Linhas 100% duplicadas | `34,335` | `3.22%` | Removidas com `drop_duplicates()` |
| Invoices canceladas (prefixo `C`) | `19,494` | `1.83%` | Cancelamentos válidos de produtos roteados para `fact_cancellations` (`17,947` linhas) |
| Invoices de ajuste (prefixo `A`) | `6` | `<0.01%` | Removidas de `fact_sales` |
| `Quantity < 0` | `22,950` | `2.15%` | Mantidas apenas em `fact_cancellations` quando vinculadas a invoice `C` válida |
| `Price <= 0` (ajustes/brindes) | `6,207` | `0.58%` | Removidas de `fact_sales` |
| `Customer ID` nulo (guest checkout) | `243,007` | `22.77%` | **Preservadas** com chave canônica `GUEST` + flag `is_guest = TRUE` |
| `Description` nula/vazia | `4,382` | `0.41%` | Tratada em `dim_product` usando a descrição mais frequente por SKU |
| `StockCode` não-produto (`POST`, `DOT`, `M`, `BANK CHARGES`, etc.) | `5,887` | `0.55%` | Filtrados das tabelas fato de produto |
| `StockCode` com múltiplas descrições | `1,232` SKUs | — | Descrição canônica definida pela maior frequência em `dim_product` |
| `Customer ID` em >1 país | `13` clientes | — | País principal em `dim_customer`; país exato da transação mantido em `fact_sales` |
| Clientes recorrentes (>1 pedido) | `4,481 / 5,942` | `75.4%` | Justifica criação real de `dim_customer` com **segmentação RFM** |

## Cobertura temporal

- Intervalo: **`2009-12-01` a `2011-12-09`** (`604` dias com venda em `739` dias corridos).
- `2011-12` é um **mês parcial** (até dia 9) — marcado dinamicamente com `is_partial_month = TRUE` na `dim_date`.

## Como executar

```powershell
python src/analysis/profiling.py
```
