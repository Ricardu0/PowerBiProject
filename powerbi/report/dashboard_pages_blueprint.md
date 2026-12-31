# Blueprint de 5 Páginas — RetailBI (Power BI Desktop)

Para um projeto de portfólio sobre **1.003.343 vendas válidas (`Online Retail II`)**, organize o relatório em **5 páginas temáticas**, com uma barra lateral ou topo consistente de segmentadores (slicers) e navegação clara entre abas.

> **Dica de navegação:** use o visual **Navegador de páginas** (`Inserir → Botões → Navegador → Navegador de páginas`) no topo de todas as páginas com altura de `36px`.

---

## Página 1 — `Executive Overview` (Visão Geral)

**Pergunta de negócio:** *Como está o desempenho global do varejo online?*

| Posição | Visual | Campos / Medidas |
| --- | --- | --- |
| Topo (subtítulo) | Cartão de texto | `[Dynamic Filter Subtitle]` |
| Topo (slicers) | Segmentações compactas | `dim_date[year]`, `fact_sales[country]`, `fact_sales[is_guest]` |
| Linha 1 (5 cards) | Cartão (novo) | `[Gross Revenue]`, `[Net Revenue]`, `[Cancelled Value]` (`[Cancellation Rate %]`), `[Total Orders]` (`[Avg Order Value]`), `[Active Customers]` |
| Esquerda (60%) | Gráfico de Linhas e Colunas | Eixo: `dim_date[year_month]` · Coluna: `[Gross Revenue (Complete Months)]` · Linha: `[Rolling 3M Avg Monthly Revenue]` |
| Direita (40%) | **Visual React (`.pbiviz`)** | Category: `dim_customer[rfm_segment]` · Revenue: `[Gross Revenue]` · Quantity: `[Units Sold]` · Orders: `[Total Orders]` · Cancelled: `[Cancelled Value]` |
| Rodapé esquerdo | Gráfico de Barras | Top 10 `fact_sales[country]` por `[Gross Revenue]` |
| Rodapé direito | Rosca / Barras 100% | `[Identified Revenue]` vs `[Guest Revenue]` |

---

## Página 2 — `Time Intelligence` (Tendências e Sazonalidade)

**Pergunta de negócio:** *Quando os clientes compram e estamos crescendo ano contra ano?*

| Posição | Visual | Campos / Medidas |
| --- | --- | --- |
| Linha 1 (4 cards) | Cartão (novo) | `[Gross Revenue (Complete Months)]`, `[YoY Growth %]`, `[MoM Growth %]`, `[Weekend Revenue Share %]` |
| Centro topo | Gráfico de Colunas Agrupadas | Eixo: `dim_date[month_short]` · Legenda: `dim_date[year]` · Valor: `[Gross Revenue (Complete Months)]` |
| Centro esquerdo | Gráfico de Cascata / Colunas | Eixo: `dim_date[year_month]` · Valor: `[MoM Growth]` *(formatação condicional verde > 0, vermelho < 0)* |
| Centro direito | **Matriz Heatmap** | Linhas: `dim_date[day_name]` · Colunas: `fact_sales[invoice_hour]` · Valor: `[Gross Revenue]` *(formatação condicional de cor de fundo)* |
| Rodapé | Tabela | `dim_date[year_month]`, `[Gross Revenue (Complete Months)]`, `[Gross Revenue PY]`, `[YoY Growth %]`, `[Net Revenue (Complete Months)]`, `[Total Orders]` |

> **Insight pronto para destacar:** há queda acentuada de vendas nos fins de semana (`dim_date[is_weekend]`), indicando perfil forte de compras **B2B / atacadistas** em horário comercial (`9h–16h`).

---

## Página 3 — `Customers & RFM` (Retenção e Segmentação)

**Pergunta de negócio:** *Quem gera a maior parte da receita e quais clientes estão em risco?*

| Posição | Visual | Campos / Medidas |
| --- | --- | --- |
| Linha 1 (5 cards) | Cartão (novo) | `[Active Customers]`, `[Repeat Customer Rate %]`, `[Avg Revenue per Customer]`, `[Champions Revenue Share %]`, `[At Risk Revenue]` |
| Esquerda | **Visual React (`.pbiviz`)** | Aba padrão `Pareto` · Category: `dim_customer[rfm_segment]` · Revenue: `[Gross Revenue]` · Orders: `[Total Orders]` |
| Direita | Gráfico de Dispersão (Scatter) | Valores: `dim_customer[customer_id]` · X: `recency_days` · Y: `frequency` · Tamanho: `monetary` · Legenda: `rfm_segment` *(filtre `is_guest = FALSE`)* |
| Rodapé esquerdo | Gráfico de Colunas | Eixo: `dim_date[year_month]` · Valor: `[New Customers (Cohort)]` |
| Rodapé direito | Tabela Top 20 Clientes | `customer_id`, `primary_country`, `rfm_segment`, `frequency`, `recency_days`, `[Gross Revenue]`, `[Avg Order Value]` |

---

## Página 4 — `Products & Cancellations` (Portfólio e Devoluções)

**Pergunta de negócio:** *Quais SKUs concentram a receita e onde estão as maiores perdas por cancelamento?*

| Posição | Visual | Campos / Medidas |
| --- | --- | --- |
| Linha 1 (5 cards) | Cartão (novo) | `[Active SKUs]`, `[Avg Revenue per SKU]`, `[Cancelled Value]`, `[Unit Return Rate %]`, `[Order Cancellation Rate %]` |
| Esquerda | Gráfico de Barras | Top 15 `dim_product[description]` por `[Gross Revenue]` *(tooltip com `[Product ABC Class]` e `[Units Sold]`)* |
| Direita | **Visual React (`.pbiviz`)** | Aba padrão `Breakdown` · Category: `dim_product[description]` · Revenue: `[Gross Revenue]` · Quantity: `[Units Sold]` · Orders: `[Total Orders]` · Cancelled: `[Cancelled Value]` |
| Rodapé esquerdo | Gráfico de Linhas | Eixo: `dim_date[year_month]` · Valor: `[Cancellation Rate %]` |
| Rodapé direito | Matriz ABC | Linhas: `[Product ABC Class]` · Valores: `[Active SKUs]`, `[Gross Revenue]`, `[Product Revenue Share %]` |

---

## Página 5 — `Geography & Markets` (Expansão Internacional)

**Pergunta de negócio:** *Como performam os mercados fora do Reino Unido?*

| Posição | Visual | Campos / Medidas |
| --- | --- | --- |
| Slicer destaque | Segmentação (botão) | Filtro rápido: `United Kingdom` vs `International` *(crie coluna calculada opcional ou slicer em `country`)* |
| Linha 1 (4 cards) | Cartão (novo) | `[Active Countries]`, `[UK Revenue]`, `[International Revenue]`, `[International Share %]` |
| Esquerda (55%) | Mapa Coroplético / Bolhas | Localização: `fact_sales[country]` · Tamanho: `[Gross Revenue]` *(filtre fora `United Kingdom` em uma versão para ver a Europa/Ásia com escala real!)* |
| Direita (45%) | **Visual React (`.pbiviz`)** | Aba padrão `Pareto` · Category: `fact_sales[country]` · Revenue: `[Gross Revenue]` · Orders: `[Total Orders]` · Cancelled: `[Cancelled Value]` |
| Rodapé | Tabela de Mercados | `country`, `[Gross Revenue]`, `[Country Revenue Share %]`, `[Total Orders]`, `[Avg Order Value]`, `[Cancellation Rate %]`, `[Active Customers]` |
