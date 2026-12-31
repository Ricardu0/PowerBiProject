# Guia de Início no Power BI Desktop — RetailBI (Online Retail II)

Guia completo para montar o modelo **Star Schema (1M+ linhas)**, validar os dados e integrar o visual React (`.pbiviz`).

---

## Passo 1 — Importar as 5 tabelas CSV

Em **Obter dados → Texto/CSV** (UTF-8, delimitador vírgula), importe de `data/processed/`:

1. `fact_sales.csv` (`1,003,343` linhas, `63.68 MB`)
2. `fact_cancellations.csv` (`17,947` linhas, `1.31 MB`)
3. `dim_date.csv` (`739` linhas)
4. `dim_product.csv` (`4,739` linhas)
5. `dim_customer.csv` (`5,853` linhas)

### Conferência de tipos (Power Query)

- Use **Localidade → Inglês (Estados Unidos)** ao converter colunas decimais (`unit_price`, `total_amount`, `abs_amount`, `avg_unit_price`, `monetary`, `avg_order_value`) para evitar erro de ponto decimal em Windows PT-BR.
- Converta colunas `date`, `first_purchase_date`, `last_purchase_date` para **Data**.
- Converta `is_guest`, `is_weekend`, `is_partial_month`, `has_sales`, `has_description`, `is_repeat_customer` para **Verdadeiro/Falso**.
- Converta `invoice_no`, `stock_code`, `customer_id`, `country` para **Texto**.

---

## Passo 2 — Relacionamentos (Star Schema)

Na **Exibição de Modelo**, crie todos com cardinalidade **`1:*`** e direção única (**Single**):

- `dim_date[date]` → `fact_sales[date]`
- `dim_date[date]` → `fact_cancellations[date]`
- `dim_product[stock_code]` → `fact_sales[stock_code]`
- `dim_product[stock_code]` → `fact_cancellations[stock_code]`
- `dim_customer[customer_id]` → `fact_sales[customer_id]`

*(Marque `dim_date` como **Tabela de Data** usando `dim_date[date]`.)*

### Classificar por coluna (*Sort by column*)

- `dim_date[month_name]` → `month`
- `dim_date[month_short]` → `month`
- `dim_date[year_month]` → `year_month_sort`
- `dim_date[day_name]` → `day_of_week`

---

## Passo 3 — Medidas DAX

Copie as medidas de [`powerbi/measures/dax_measures.md`](../measures/dax_measures.md).

---

## Passo 4 — Importar e usar o visual React (`.pbiviz`)

1. No painel **Visualizações** → **`...` → Importar um visual de um arquivo**.
2. Selecione:
   `visuals\retailbi-custom-visual\dist\retailbiCustomVisual073BA31825BA4141ACAB0E7205436F6E.1.0.0.0.pbiviz`
3. Nas configurações de formatação (`RetailBI Settings`), troque `Currency symbol` para **`£`**.
4. Experimente mapear:
   - **Category:** `dim_customer[rfm_segment]` *(ou `fact_sales[country]` / `dim_date[year_month]`)*
   - **Revenue:** `[Gross Revenue]`
   - **Quantity:** `[Units Sold]`
   - **Transactions:** `[Total Orders]`

---

## Passo 5 — Checklist de validação

- [ ] Sem filtros: **`£19,664,329.42`** (Gross) · **`£958,414.27`** (Cancelled) · **`£18,705,915.15`** (Net) · **`11,188,047`** unidades · **`39,519`** pedidos.
- [ ] `Champions` no `.pbiviz` exibe **`1,279` clientes** / **`£11,606,444.12`** ao usar `dim_customer[rfm_segment]`.
- [ ] Em gráficos mensais com `dim_date[is_partial_month] = FALSE`, `2011-12` não distorce a comparação YoY.
- [ ] Salve o arquivo final como `powerbi/report/retailbi_report.pbix`.
