# Fase 04 — Validação e Data Quality

- **Script:** [`src/validation/validate.py`](../src/validation/validate.py)
- **Testes automatizados:** [`tests/test_pipeline.py`](../tests/test_pipeline.py)

## Gate de qualidade (bloqueia exportação em caso de falha)

O pipeline executa **21 regras automatizadas** antes de gravar qualquer CSV em `data/processed/`:

- **`fact_sales`:** não vazia, zero nulos, `quantity > 0`, `unit_price > 0`, `total_amount > 0`, integridade financeira (`total_amount = quantity × unit_price`), ausência de prefixo `C`, hora válida (`0–23`).
- **`fact_cancellations`:** não vazia, prefixo `C` + `quantity < 0`, zero nulos.
- **`dim_date`:** datas únicas, calendário 100% contínuo (passo de 1 dia), zero nulos.
- **`dim_product`:** `stock_code` único, zero nulos.
- **`dim_customer`:** `customer_id` único, zero nulos, `rfm_segment` preenchido.
- **Integridade referencial:** `0` órfãos em:
  - `fact_sales[date]` → `dim_date[date]`
  - `fact_cancellations[date]` → `dim_date[date]`
  - `fact_sales[stock_code]` e `fact_cancellations[stock_code]` → `dim_product[stock_code]`
  - `fact_sales[customer_id]` → `dim_customer[customer_id]`

## Resultado mais recente

- **Data Quality:** `21/21` regras aprovadas (`PASS`)
- **`pytest`:** `3 passed` (testes unitários + integração ponta a ponta sobre o dataset real de 1M+ linhas)

## Como executar

```powershell
python -m pytest -v
```
