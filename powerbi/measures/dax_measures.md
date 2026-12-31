# Biblioteca Completa de Medidas DAX — RetailBI (Online Retail II)

Crie uma tabela dedicada para as medidas:
`Modelagem → Nova tabela → _Measures = ROW("Dummy", 1)` (depois oculte a coluna `Dummy`).

> **Dica de organização (Display Folders):** na exibição de Modelo, selecione cada medida e preencha o campo **Pasta de exibição** com o nome da seção (ex.: `01. Sales`, `02. Cancellations`, `03. Customers & RFM`, `04. Products`, `05. Geography`, `06. Time Intelligence`, `07. Dynamic Text`). O modelo fica limpo e com cara de projeto corporativo.

---

## `01. Sales` — Vendas e Ticket

```dax
Gross Revenue =
SUM ( fact_sales[total_amount] )
```

```dax
Units Sold =
SUM ( fact_sales[quantity] )
```

```dax
Total Orders =
DISTINCTCOUNT ( fact_sales[invoice_no] )
```

```dax
Total Order Lines =
COUNTROWS ( fact_sales )
```

```dax
Avg Order Value =
DIVIDE ( [Gross Revenue], [Total Orders], 0 )
```

```dax
Avg Units per Order =
DIVIDE ( [Units Sold], [Total Orders], 0 )
```

```dax
Avg Unit Price =
DIVIDE ( [Gross Revenue], [Units Sold], 0 )
```

```dax
Avg Lines per Order =
DIVIDE ( [Total Order Lines], [Total Orders], 0 )
```

---

## `02. Cancellations` — Devoluções e Perdas

```dax
Cancelled Value =
SUM ( fact_cancellations[abs_amount] )
```

```dax
Cancelled Units =
SUM ( fact_cancellations[abs_quantity] )
```

```dax
Cancelled Orders =
DISTINCTCOUNT ( fact_cancellations[invoice_no] )
```

```dax
Net Revenue =
[Gross Revenue] - [Cancelled Value]
```

```dax
Cancellation Rate % =
DIVIDE ( [Cancelled Value], [Gross Revenue], 0 )
```

```dax
Unit Return Rate % =
DIVIDE ( [Cancelled Units], [Units Sold], 0 )
```

```dax
Order Cancellation Rate % =
DIVIDE ( [Cancelled Orders], [Total Orders] + [Cancelled Orders], 0 )
```

```dax
Avg Cancelled Order Value =
DIVIDE ( [Cancelled Value], [Cancelled Orders], 0 )
```

---

## `03. Customers & RFM` — Clientes, Recorrência e LTV

```dax
Active Customers =
CALCULATE (
    DISTINCTCOUNT ( fact_sales[customer_id] ),
    fact_sales[is_guest] = FALSE ()
)
```

```dax
Identified Revenue =
CALCULATE ( [Gross Revenue], fact_sales[is_guest] = FALSE () )
```

```dax
Guest Revenue =
CALCULATE ( [Gross Revenue], fact_sales[is_guest] = TRUE () )
```

```dax
Guest Share % =
DIVIDE ( [Guest Revenue], [Gross Revenue], 0 )
```

```dax
Identified Orders =
CALCULATE ( [Total Orders], fact_sales[is_guest] = FALSE () )
```

```dax
Guest Orders =
CALCULATE ( [Total Orders], fact_sales[is_guest] = TRUE () )
```

```dax
Repeat Customers =
CALCULATE (
    DISTINCTCOUNT ( dim_customer[customer_id] ),
    dim_customer[is_guest] = FALSE (),
    dim_customer[is_repeat_customer] = TRUE ()
)
```

```dax
Repeat Customer Rate % =
DIVIDE ( [Repeat Customers], [Active Customers], 0 )
```

```dax
Avg Revenue per Customer =
DIVIDE ( [Identified Revenue], [Active Customers], 0 )
```

```dax
Avg Orders per Customer =
DIVIDE ( [Identified Orders], [Active Customers], 0 )
```

```dax
Champions Revenue =
CALCULATE (
    [Identified Revenue],
    dim_customer[rfm_segment] = "Champions"
)
```

```dax
Champions Revenue Share % =
DIVIDE ( [Champions Revenue], [Identified Revenue], 0 )
```

```dax
At Risk Revenue =
CALCULATE (
    [Identified Revenue],
    dim_customer[rfm_segment] = "At Risk"
)
```

```dax
New Customers (Cohort) =
VAR PeriodStart = MIN ( dim_date[date] )
VAR PeriodEnd = MAX ( dim_date[date] )
RETURN
    CALCULATE (
        DISTINCTCOUNT ( dim_customer[customer_id] ),
        dim_customer[is_guest] = FALSE (),
        dim_customer[first_purchase_date] >= PeriodStart,
        dim_customer[first_purchase_date] <= PeriodEnd
    )
```

---

## `04. Products` — Catálogo e Concentração

```dax
Active SKUs =
DISTINCTCOUNT ( fact_sales[stock_code] )
```

```dax
Avg Revenue per SKU =
DIVIDE ( [Gross Revenue], [Active SKUs], 0 )
```

```dax
Product Revenue Rank =
IF (
    HASONEVALUE ( dim_product[stock_code] ) || HASONEVALUE ( dim_product[description] ),
    RANKX (
        ALLSELECTED ( dim_product[description] ),
        [Gross Revenue],
        ,
        DESC,
        DENSE
    )
)
```

```dax
Product Revenue Share % =
DIVIDE (
    [Gross Revenue],
    CALCULATE ( [Gross Revenue], ALLSELECTED ( dim_product ) ),
    0
)
```

```dax
Product Cumulative Share % =
VAR CurrentRev = [Gross Revenue]
VAR AllRev = CALCULATE ( [Gross Revenue], ALLSELECTED ( dim_product ) )
VAR CumRev =
    CALCULATE (
        [Gross Revenue],
        FILTER (
            ALLSELECTED ( dim_product ),
            [Gross Revenue] >= CurrentRev
        )
    )
RETURN
    IF ( ISINSCOPE ( dim_product[description] ), DIVIDE ( CumRev, AllRev, 0 ) )
```

```dax
Product ABC Class =
VAR CumPct = [Product Cumulative Share %]
RETURN
    SWITCH (
        TRUE (),
        ISBLANK ( CumPct ), BLANK (),
        CumPct <= 0.80, "A (Top 80%)",
        CumPct <= 0.95, "B (Next 15%)",
        "C (Tail 5%)"
    )
```

---

## `05. Geography` — Mercados e Internacionalização

```dax
Active Countries =
DISTINCTCOUNT ( fact_sales[country] )
```

```dax
UK Revenue =
CALCULATE ( [Gross Revenue], fact_sales[country] = "United Kingdom" )
```

```dax
International Revenue =
CALCULATE ( [Gross Revenue], fact_sales[country] <> "United Kingdom" )
```

```dax
International Share % =
DIVIDE ( [International Revenue], [Gross Revenue], 0 )
```

```dax
Country Revenue Share % =
DIVIDE (
    [Gross Revenue],
    CALCULATE ( [Gross Revenue], ALLSELECTED ( fact_sales[country] ) ),
    0
)
```

---

## `06. Time Intelligence` — Tendências, YoY, MoM e Médias Móveis

> `2011-12` termina em **2011-12-09**. As medidas abaixo filtram `dim_date[is_partial_month] = FALSE()` para evitar quedas falsas em gráficos mensais e comparações anuais.

```dax
Gross Revenue (Complete Months) =
CALCULATE (
    [Gross Revenue],
    dim_date[is_partial_month] = FALSE ()
)
```

```dax
Net Revenue (Complete Months) =
CALCULATE (
    [Net Revenue],
    dim_date[is_partial_month] = FALSE ()
)
```

```dax
Gross Revenue PY =
CALCULATE (
    [Gross Revenue (Complete Months)],
    SAMEPERIODLASTYEAR ( dim_date[date] )
)
```

```dax
YoY Growth =
VAR Cur = [Gross Revenue (Complete Months)]
VAR Prev = [Gross Revenue PY]
RETURN
    IF ( NOT ISBLANK ( Cur ) && NOT ISBLANK ( Prev ), Cur - Prev )
```

```dax
YoY Growth % =
DIVIDE ( [YoY Growth], [Gross Revenue PY] )
```

```dax
Gross Revenue PM =
CALCULATE (
    [Gross Revenue (Complete Months)],
    DATEADD ( dim_date[date], -1, MONTH )
)
```

```dax
MoM Growth =
VAR Cur = [Gross Revenue (Complete Months)]
VAR Prev = [Gross Revenue PM]
RETURN
    IF ( NOT ISBLANK ( Cur ) && NOT ISBLANK ( Prev ), Cur - Prev )
```

```dax
MoM Growth % =
DIVIDE ( [MoM Growth], [Gross Revenue PM] )
```

```dax
YTD Gross Revenue =
TOTALYTD ( [Gross Revenue], dim_date[date] )
```

```dax
Rolling 3M Revenue =
CALCULATE (
    [Gross Revenue (Complete Months)],
    DATESINPERIOD ( dim_date[date], MAX ( dim_date[date] ), -3, MONTH )
)
```

```dax
Rolling 3M Avg Monthly Revenue =
DIVIDE ( [Rolling 3M Revenue], 3, 0 )
```

```dax
Weekend Revenue Share % =
DIVIDE (
    CALCULATE ( [Gross Revenue], dim_date[is_weekend] = TRUE () ),
    [Gross Revenue],
    0
)
```

```dax
Peak Hour Flag =
VAR CurrentHourRev = [Gross Revenue]
VAR MaxHourRev =
    MAXX (
        ALLSELECTED ( fact_sales[invoice_hour] ),
        [Gross Revenue]
    )
RETURN
    IF ( CurrentHourRev = MaxHourRev, 1, 0 )
```

---

## `07. Dynamic Text` — Títulos e Contexto Reativo

```dax
Dynamic Filter Subtitle =
VAR SelYear =
    IF (
        ISFILTERED ( dim_date[year] ),
        CONCATENATEX ( VALUES ( dim_date[year] ), dim_date[year], ", " ),
        "2009–2011"
    )
VAR SelCountry =
    IF (
        ISFILTERED ( fact_sales[country] ),
        CONCATENATEX ( TOPN ( 3, VALUES ( fact_sales[country] ) ), fact_sales[country], ", " ),
        "All 43 countries"
    )
RETURN
    "Period: " & SelYear & "  ·  Markets: " & SelCountry
```

---

## Valores de Referência (validação rápida contra Python)

| Métrica | Valor esperado (sem filtros) |
| --- | ---: |
| `Gross Revenue` | `£19,664,329.42` |
| `Cancelled Value` | `£958,414.27` |
| `Net Revenue` | `£18,705,915.15` |
| `Cancellation Rate %` | `4.87%` |
| `Units Sold` | `11,188,047` |
| `Total Orders` | `39,519` |
| `Avg Order Value` | `£497.59` |
| `Identified Revenue` | `£17,068,582.72` |
| `Guest Revenue` | `£2,595,746.70` (`13.2%`) |
| `UK Revenue` | `£16,821,487.17` (`85.5%`) |
| `International Revenue` | `£2,842,842.25` (`14.5%`) |
| `Champions Revenue Share %` | `68.0%` (`£11,606,444.12`) |
