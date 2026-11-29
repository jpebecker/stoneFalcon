# Entregáveis F8 e F9

| Arquivo | O que é |
|---|---|
| `analise-financeira.xlsx` | **F8.** 13 abas com fórmulas vivas (Leia-me, Premissas, Investimento (CAPEX), Operação (OPEX), Tokens, Multimodelo, Benefícios, Fluxo de caixa, Cenários, Sensibilidade, Construir × comprar, Resumo para slides, Motor). Fonte única de premissas na aba Premissas. |
| `apresentacao.pptx` | **F9.** 24 slides principais + 10 anexos (A1 a A10, que são os Anexos A a J), com notas do apresentador (texto falado e tempo; 9 min 25 s). Gráficos nativos; todo número passa por `N()`, `REF()`, `FL()` ou `PL()`. A ordem e a história estão em [`docs/STORYBOARD.md`](../docs/STORYBOARD.md); falas e checklist, em [`docs/ENSAIO-GERAL.md`](../docs/ENSAIO-GERAL.md). |
| `apresentacao.pdf` | O mesmo deck em PDF (reserva). `apresentacao-banca-2026-11.pdf` é o deck que a banca viu, guardado como registro. |
| `checagem-numeros.md` | Cada número do deck → célula do Excel, fonte original (mercado) ou `fluxos.json` (sistema). Gerado junto com o deck. |
| `telas/` | Imagens. O deck usa: 01, 02 e 06 (`capturar_telas.py deck`), 22 e 24 a 28 (`capturar_telas.py novas`), todas capturadas na **8.4.0**, e `personas.png` e `fluxo-suporte.png`, feitas à mão. As demais são prints da v6 e da v7, fora do deck. |
| `gifs/` | Vídeo de reserva (13 GIFs, fora do Git), gravado por `gravar_gifs.py`; os da demo são o 02 e o 04. |
| `gerador/` | Scripts que reproduzem tudo a partir das premissas. |

> **Versão dos entregáveis:** **8.4.0**.

## Células usadas na cascata do pedido (aba "Resumo para slides")

| Célula | Número |
|---|---|
| C5 | Plataforma: desenvolvimento + implantação + 15% de contingência |
| C41, C42 | 2 conectores antes do piloto; 3 meses de operação do piloto |
| C31 | Tranche 1, o pedido |
| C43 | Tranche 2 |
| C44 a C51 | Rótulos do slide: equipe, meses de construção, contingência e quantidade de conectores |

## Números principais (cenário base)

Payback no **mês 21**, VPL de **R$ 0,77 mi** (36 meses, 12% a.a.) e TIR de **57% a.a.**, iguais aos da calculadora do protótipo.
**Margem de segurança:** a premissa é **25%** de adoção e o equilíbrio é perto de **15%**.
O pedido (tranche 1) é de **R$ 0,91 mi**: plataforma (R$ 690 mil) + 2 conectores (R$ 150 mil) + 3 meses de piloto (R$ 68,7 mil). A tranche 2 (R$ 150 mil) só sai se as metas passarem.
Outros cenários: base com dados simulados ("Base medido" na planilha), mês 17; otimista, mês 11; **conservador, não se paga em 36 meses** (Anexo I).
A operação pesa mais que os tokens, que são 1% a 4% do custo total; o roteador corta 70% do custo de tokens no mix de agentes da demo.

## Fontes

Referências de mercado do slide 4, abertas nas páginas originais e conferidas em **28/11/2026** (também no Anexo B):

| No slide | Fonte | Publicado em |
|---|---|---|
| 88% das organizações pesquisadas usam IA; agentes ainda são raros | [Stanford AI Index 2026, capítulo Economia](https://hai.stanford.edu/ai-index/2026-ai-index-report/economy) | 13/04/2026 |
| 362 incidentes de IA documentados (233 em 2024) | [Stanford AI Index 2026](https://hai.stanford.edu/ai-index/2026-ai-index-report) | 13/04/2026 |
| Mais de 40% dos projetos de IA agêntica cancelados até o fim de 2027 (previsão) | [Gartner, comunicado à imprensa](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027) | 25/06/2025 |

Custos da equipe e origem de cada degrau do pedido: [`docs/custos-estimados.txt`](../docs/custos-estimados.txt). Preços e câmbio: Anexo B e aba Premissas.

## Regerar

Pré-requisitos: Windows com Excel e PowerPoint (o recálculo usa o Excel via COM; não há LibreOffice nesta máquina), Python 3.11+, Node 18+.

```bash
cd entregaveis/gerador
uv venv .venv && uv pip install --python .venv/Scripts/python.exe openpyxl pydantic pywin32 selenium requests
npm install
.venv/Scripts/python.exe gerar_excel.py           # escreve o .xlsx (fórmulas)
.venv/Scripts/python.exe recalcular.py            # recalcula no Excel e falha se houver erro de fórmula
.venv/Scripts/python.exe testar_consistencia.py   # Excel × calculadora.projetar(), mês a mês, tolerância R$ 1
.venv/Scripts/python.exe capturar_telas.py deck   # telas 01, 02 e 06 (app ligado em localhost:8765; reinicia a demo)
.venv/Scripts/python.exe capturar_telas.py novas  # telas 22 a 28, também em docs/prints/ (reinicia a demo)
.venv/Scripts/python.exe exportar_resumo.py       # aba Resumo -> resumo.json
(cd ../../backend && uv run --frozen python ../entregaveis/gerador/exportar_fluxos.py)  # fluxos.json: pede ao sistema (banco temporário)
node gerar_apresentacao.js                        # deck + checagem-numeros.md (--com-fotos para a versão com a equipe)
```

O PDF é exportado do PowerPoint. O vídeo de reserva usa outras dependências (ver o cabeçalho de `gravar_gifs.py`).

## Decisões tomadas

1. **Tempo:** 9 min 25 s, com a demo dentro (slide 8, 1 min 15 s).
2. **Demo:** ao vivo, com os GIFs 02 e 04 como reserva.
3. **Modelos reais:** sem chave. O cenário "Base medido" usa o tamanho dos passos e o roteador do código; o histórico e o piloto são **simulados**, não medição. No deck ele se chama "Base com dados simulados".
4. **Construir × comprar:** Microsoft Copilot Studio, Zapier Agents e n8n Business, com preços públicos de 15/11/2026 (Anexo E).
5. **Cenário de vitrine:** base com as premissas da equipe (mês 21). O conservador sai da fala e fica nos anexos.
6. **Identidade:** a do StoneFalcon (verde-pedra e rosa PinkFalcon), sem marca da Stone. Fonte Calibri, para abrir igual no PowerPoint e no Google Slides (Bricolage/Instrument não vêm instaladas).

## Achados que a equipe precisa saber

- **Tokens do documento:** recalculado com as premissas do próprio documento dá ≈ R$ 7,7 mil/mês. Os R$ 8,5 mil reaparecem convertendo pela cotação do **euro** (6,12): provável troca de moeda.
- **Câmbio:** o modelo usa R$ 5,52 (igual ao protótipo). A PTAX de 13/11/2026 foi R$ 5,6518; o efeito é pequeno porque tokens pesam 1% a 4%.
- **Construir × comprar não é vitória de custo no base:** com o volume do cenário base, Copilot Studio e Zapier saem R$ 0,24 a 0,28 mi mais baratos em 36 meses (não há desenvolvimento). Construir fica mais barato a partir de ~1,5× o volume do base, e o argumento principal é governança, dados e integração. O Anexo E diz isso abertamente.
- **Painel × deck:** o Painel (slide 16) projeta payback no mês 23 e economia do roteador de 38% com o histórico da demo; o deck usa as premissas (mês 21) e os 70% da planilha. As notas do slide 16 explicam.
- **Limite do modelo:** como a calculadora, o fluxo põe o investimento no mês 0 e o benefício desde o mês 1; os 5 meses de construção atrasariam o payback.
- **Imagem feita à mão:** `telas/fluxo-suporte.png` (Anexo G) diz "Mariana" onde é Marina.

## Falta fazer (pessoas)

- Cronometrar o pitch com a demo ao vivo (a equipe estima 8 min 30 s; a fala sem a demo levou 4 min; as notas somam 9 min 25 s).
- Teste de 30 s do slide 7 com alguém sem formação técnica.
- Revisão das premissas com a equipe (F8.6).
- Corrigir o nome na imagem do Anexo G.
- Conferir preços e câmbio na véspera e rodar de novo os geradores.
