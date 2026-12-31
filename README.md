# RetailBI (`PowerBiProject`)

Projeto de Business Intelligence focado em **engenharia de dados**, **ETL**, **qualidade de dados**, **modelagem analítica** e visualização no **Power BI** com componentes personalizados em **React, HTML e CSS**.

> **Prioridade atual:** construir e validar uma base de dados confiável antes de iniciar a construção do dashboard e dos visuais personalizados.

---

## 1. Arquitetura

```text
Kaggle (Retail Sales Dataset)
  └── Python + Pandas (ETL, Profiling, Validação)
        └── CSVs tratados e validados (data/processed/)
              └── Power BI (Modelagem, DAX, Relatórios)
                    └── React / HTML / CSS (Power BI Visuals SDK)
```

- **Fonte:** [Retail Sales Dataset — Kaggle](https://www.kaggle.com/datasets/mohammadtalib786/retail-sales-dataset) (`mohammadtalib786/retail-sales-dataset`)
- **Custom Visuals:** React será utilizado dentro de um visual personalizado desenvolvido com o **Power BI Visuals SDK** (`visuals/retailbi-custom-visual/`).

---

## 2. Estrutura do Repositório

```text
PowerBiProject/
├── data/
│   ├── raw/                        # Dados originais do Kaggle (ignorado no Git)
│   └── processed/                  # CSVs tratados para o Power BI (ignorado no Git)
├── src/
│   ├── extraction/
│   │   └── extract.py              # Extração via KaggleHub
│   ├── analysis/
│   │   └── profiling.py            # Análise exploratória e profiling
│   ├── transformation/
│   │   └── transform.py            # Limpeza e transformação
│   ├── validation/
│   │   └── validate.py             # Regras automatizadas de qualidade
│   └── export/
│       └── export.py               # Exportação dos CSVs finais
├── powerbi/
│   ├── report/                     # Arquivos do relatório (.pbix / documentação)
│   ├── measures/                   # Documentação das medidas DAX
│   └── html/                       # Snippets HTML/CSS de apoio
├── visuals/
│   └── retailbi-custom-visual/     # Visual personalizado React (Power BI Visuals SDK)
├── tests/                          # Testes automatizados da pipeline (pytest)
├── requirements.txt
├── .gitignore
└── README.md
```

---

## 3. Esquema Esperado e Regras de Negócio

| Atributo | Tipo Esperado |
| --- | --- |
| `Transaction ID` | Inteiro |
| `Date` | Data |
| `Customer ID` | Texto |
| `Gender` | Texto |
| `Age` | Inteiro |
| `Product Category` | Texto |
| `Quantity` | Inteiro |
| `Price per Unit` | Decimal |
| `Total Amount` | Decimal |

Regras que serão verificadas na etapa de validação:

1. **Identificação da transação:** cada `Transaction ID` deve ser único.
2. **Integridade financeira:** `Total Amount = Quantity × Price per Unit`.
3. **Integridade temporal:** datas válidas que permitam análises mensais e anuais.
4. **Consistência dos clientes:** avaliar se `Customer ID` se repete entre transações antes de decidir pela criação de `dim_customer`.

---

## 4. Como Configurar o Ambiente

```powershell
# Criar ambiente virtual
python -m venv .venv

# Ativar no PowerShell
.\.venv\Scripts\Activate.ps1

# Instalar dependências
pip install -r requirements.txt
```

---

## 5. Roteiro

- [x] Configuração do repositório e estrutura de pastas
- [ ] Extração do dataset original (`extract.py`)
- [ ] Data Profiling (`profiling.py`)
- [ ] Data Cleaning & Transformation (`transform.py`)
- [ ] Avaliação da modelagem analítica (fato e dimensões)
- [ ] Data Quality & testes (`validate.py` e `tests/`)
- [ ] Exportação dos CSVs (`export.py`)
- [ ] Modelagem e relatório no Power BI
- [ ] Visual personalizado em React (`visuals/retailbi-custom-visual/`)
