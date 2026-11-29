# Plano: slides que acompanham o sistema novo (e docs dos entregáveis)

Base: o fim de [`PLANO-PILOTO-SIMULADO.md`](PLANO-PILOTO-SIMULADO.md) (versão 8.4.0, todos os tickets `done`).
**Não comece antes disso:** os slides usam prints e números da interface nova. Um ticket = um commit.

## Como rodar este plano num chat

Cole no chat (Claude Code, na raiz `v8/stoneFalcon`):

> Leia `docs/PLANO-SLIDES-PILOTO.md` e `entregaveis/LEIA-ME.md`. Confira que `docs/PLANO-PILOTO-SIMULADO.md` está
> todo `done`. Pegue o **primeiro ticket `todo` da tabela Resumo cujos bloqueios estejam todos `done`**, implemente,
> rode as checagens do ticket, marque os itens `[x]`, mude o status para `done` e faça um commit `<ID>: <título>`.
> Pare e me mostre o resultado antes do próximo ticket.

Regras para quem executa:

- **Ordem:** slides (A01–A11) e, junto, os ajustes de docs (DS01–DS02); DS03 roda por último.
- **Checagens de todo ticket de slide:** `cd entregaveis/gerador && node gerar_apresentacao.js` sem erro de
  "Número sem origem no Excel" e `checagem-numeros.md` regenerado. Se mudar premissa ou célula: `recalcular.py` →
  `exportar_resumo.py` antes, e `testar_consistencia.py` verde depois.
- **Prints só pelo `capturar_telas.py`**, nunca editados à mão: o slide mostra a mesma tela que a banca vê na demo.
- **Não invente número.** Todo número do deck passa por `N()`. Referência de mercado só com URL e data de conferência
  (A03).
- Se um ticket ficar grande demais para um commit, divida em `A01a`, `A01b`… nesta tabela antes de começar.

## Contexto

- **O deck final foi editado à mão** (25 págs.: equipe, personas, casos RH/Suporte em fluxograma, "Valor potencial",
  fechamento) e divergiu do gerador (`entregaveis/gerador/gerar_apresentacao.js`, 20 slides da v7). A01 traz o
  gerador para a estrutura final, para manter o rastreio de cada número (`N()` → `checagem-numeros.md`).
- Problemas apontados no deck final: Big Idea só no último slide; payback com o conservador em vermelho (o que mais
  chama atenção); "Valor potencial" sem número; R$ 0,99 mi (slide 13) × R$ 0,91 mi (slide 20) sem ponte; títulos
  defensivos ("os tokens são *só* 1% a 4%"); ressalvas repetidas em quase todo slide; contador "/21" em 25 págs.

### Feedback → tickets

| Feedback da banca | Slides | Docs |
|---|---|---|
| Fluxograma AS IS × TO BE na apresentação | A04 | DS01 |
| Controle de uso e qualidade | A09 | DS02 |
| Deixar claro o porquê da precificação | A05 | DS01, DS02 |
| Narrativa de pitch otimista, sem pior caso em tudo | A02, A06 | DS01 |
| Storytelling com dados (livro) | A02, A06, A07 | DS01 (ENSAIO) |
| Ideias complexas em bullets e passos bem determinados | A08, A09 | — |
| Referências de mercado de IA | A03 | DS02 |
| Arquitetura simples para qualquer leitor (tabela com blocos) | A08 | DS02 |
| Aprendizado guiado / onboarding | A09 | — |
| Integrar sistemas não homologáveis | A09 | — |
| Auditar agentes e escolhas (baseadas em quê) | A09 | — |

## Resumo

| # | Ticket | Bloqueado por | Status |
|---|---|---|---|
| **Slides** | | | |
| A01 | Deck final como linha de base do gerador | plano do piloto `done` | done |
| A02 | Big Idea, storyboard e títulos-conclusão | A01 | done |
| A03 | Referências de mercado verificadas | A01 | done |
| A04 | Fluxos AS IS × TO BE nos slides de caso | A02 | done |
| A05 | Precificação explicada em cascata | A02 | done |
| A06 | Payback redesenhado (foco no base) | A02 | done |
| A07 | Valor potencial com números | A02 | done |
| A08 | Arquitetura em tabela de blocos | A02 | done |
| A09 | Slides do produto novo (qualidade, recibo, escada, onboarding) | A02 | done |
| A10 | Tela de decisão e o pedido | A05, A07 | done |
| A11 | Regerar, conferir e ensaiar | A03, A04, A06, A08, A09, A10 | done |
| **Ajustes de documentação** | | | |
| DS01 | LEIA-ME dos entregáveis e ENSAIO-GERAL | A11 | done |
| DS02 | Docs que citam o deck, os números ou as fontes | A03, A05, A08, A10 | done |
| DS03 | Validação dos números do deck nas docs | DS01, DS02 | done |

Fronteira inicial: **A01**.

---

# Slides

Princípios para todos os tickets de slide (*Storytelling with Data*, Cole Nussbaumer Knaflic):

1. **Contexto:** quem é o público (board), o que ele precisa decidir (aprovar a tranche 1), como (pitch de 8–10 min).
2. **Big Idea** em uma frase e **história de 3 minutos** antes de abrir o PowerPoint.
3. **Um visual por mensagem**, o mais simples que mostra o ponto.
4. **Tirar a poluição:** sem bordas, grades, legendas separadas e ressalvas repetidas.
5. **Foco com cor:** a série que importa na cor da marca, o resto em cinza; vermelho só para ação.
6. **Título = conclusão** (título-ação), e o corpo prova o título.
7. **Arco:** começo (o problema da Stone), meio (a solução e a prova), fim (o pedido e o que muda).

Regras de tom (feedback "otimista"): o pitch lidera com o **cenário base e a margem de segurança**; o conservador vai
para o anexo; as ressalvas ("simulado", "a validar") ficam num **rodapé padrão único** e nas notas do apresentador.
Ideias complexas viram **3 a 5 passos numerados ou bullets de ≤ 12 palavras**.

# A01: Deck final como linha de base do gerador

**O que construir:** trazer a estrutura do deck final da banca (25 págs., guardado em
`entregaveis/apresentacao-banca-2026-11.pdf`) para `gerar_apresentacao.js`, que hoje gera
a estrutura v7 (20 slides): equipe, personas, casos RH (Carla) e Suporte (Marina), "Valor potencial", fechamento e
"Obrigado". Imagens que foram feitas à mão viram arquivos em `entregaveis/telas/` ou são substituídas pelos prints de
S11. Corrigir o contador de páginas (o final mostrava "/21" em 25 págs.).

**Bloqueado por:** plano do piloto `done` (S11 e D04).

**Status:** done

- [x] PDF final guardado em `entregaveis/apresentacao-banca-2026-11.pdf` (decisão da equipe: o slide de equipe e os nomes dos integrantes são públicos, como crédito de quem desenvolveu o projeto).
- [x] Slide "Equipe PinkFalcon" (nomes e cursos) mantido no deck gerado.
- [x] Deck gerado tem a mesma ordem e os mesmos textos do final, antes de qualquer mudança de conteúdo (diff de texto slide a slide).
- [x] Todo número continua passando por `N()`; `checagem-numeros.md` regenerado.
- [x] Contador "n/total" correto, anexos fora da contagem principal.

Notas da execução: no slide do tornado, os nomes das premissas vêm da planilha (a lista digitada no PDF não batia
com as barras). "Custo comparado no slide 11" foi mantido como no final, mas a comparação está no slide 15
(acertar em A02). As fotos da equipe ficam fora do Git: o `apresentacao.pptx` versionado mostra as iniciais. A versão
com fotos sai com `node gerar_apresentacao.js --com-fotos` (lê `entregaveis/telas/equipe/`).

# A02: Big Idea, storyboard e títulos-conclusão

**O que construir:** um storyboard (em `docs/STORYBOARD.md` ou nas notas) com a história de 3 minutos e a ordem nova
dos slides. A Big Idea **"A Stone pode democratizar a IA sem descentralizar o controle"** sai do fim e vai para a
abertura; cada slide seguinte prova *autonomia* ou *controle*. Reescrever todos os títulos como conclusão. Remover o
tom defensivo (ex.: "os tokens são *só* 1% a 4%" → "90% do investimento é o time que constrói e sustenta a
plataforma"). Concentrar as ressalvas no rodapé padrão.

**Bloqueado por:** A01

**Status:** done

- [x] Storyboard aprovado pela equipe antes de mexer no gerador.
- [x] Nenhum título-rótulo ("Quanto custa", "Riscos"); todos são frases com verbo.
- [x] Ressalvas fora do corpo dos slides (só rodapé e notas).
- [x] Notas do apresentador reescritas com tempo por slide (soma 8–10 min).

Notas da execução: storyboard em [`STORYBOARD.md`](STORYBOARD.md). As notas somam 7 min 15 s; os 9 min 25 s
fecham quando os slides de A03, A09 e A10 entrarem (conferir em A11).

# A03: Referências de mercado verificadas

**O que construir:** 3 a 5 referências de mercado sobre adoção de IA e plataformas agênticas institucionais, para um
slide "Por que agora" (depois do contexto da Stone) e citações pontuais. Candidatas a conferir: relatórios anuais de
adoção de IA (McKinsey *State of AI*, Stanford *AI Index*), previsões do Gartner sobre IA agêntica (ex.: a de 2025 sobre
cancelamento de projetos agênticos por custo e falta de governança, que reforça o diferencial), casos públicos de
empresas com agentes em atendimento. **Só entra o que for conferido na fonte original.**

**Bloqueado por:** A01

**Status:** done

- [x] Cada número com URL, data de publicação e data de conferência no Anexo B.
- [x] Nada de número de segunda mão (blog citando relatório) sem abrir o relatório.
- [x] A narrativa liga cada referência a um ponto do StoneFalcon (governança, custo, adoção).

Notas da execução: entraram três referências, de duas fontes (Stanford AI Index 2026 e Gartner), conferidas nas
páginas originais em 28/11/2026. O *State of AI* da McKinsey ficou fora: a página não carregou. Casos de empresas
com agentes em atendimento não foram pesquisados.

# A04: Fluxos AS IS × TO BE nos slides de caso

**O que construir:** os slides de caso (RH/Carla, Suporte/Marina e o caso principal da Marina) mostram **o antes e o
depois** com o mesmo visual do sistema (print do componente de S02 ou redesenho fiel), com os minutos e o delta. Um
slide de "Da ideia à execução" em 3 passos numerados.

**Bloqueado por:** A02

**Status:** done

- [x] O visual do slide é o mesmo da tela (quem viu a demo reconhece).
- [x] Minutos e delta com origem; no slide, só o selo; a explicação vai nas notas.
- [x] No máximo 8 passos por raia, texto ≤ 6 palavras por passo.

Notas da execução: redesenho fiel de `FluxoAntesDepois.tsx`, com os dados de `entregaveis/gerador/fluxos.json`
(`exportar_fluxos.py` pede ao sistema, com o piloto simulado ligado). RH = roteiro da Carla; Suporte = roteiro principal
da Marina. O caso do Power BI não tem processo nem minutos no protótipo e foi para o Anexo G.

# A05: Precificação explicada em cascata

**O que construir:** um gráfico de cascata nativo (pptxgenjs) que explica o pedido. Os valores são **estimativas da
planilha financeira do projeto** (`analise-financeira.xlsx`, gerada por `gerador/gerar_excel.py`), conferidas em
25/11/2026 na aba "Investimento (CAPEX)", seção "Faseamento proposto":

| Degrau | Valor | Fórmula na planilha |
|---|---|---|
| Plataforma (desenvolvimento + implantação + 15% de contingência) | R$ 690.000 | `investimento_inicial` (CAPEX!D14) |
| 2 conectores antes do piloto (Atendimento e Risco) | R$ 150.000 | `piloto_modulos` (2) × `modulo_valor` (R$ 75.000) |
| 3 meses de operação do piloto (hospedagem + sustentação) | R$ 68.700 | `piloto_meses` (3) × `custo_fixo_mensal` (R$ 22.900) |
| **Tranche 1: o pedido** | **R$ 908.700** | CAPEX!E32 = `piloto_tranche1` |
| Tranche 2: 2 conectores restantes, só com as metas | R$ 150.000 | CAPEX!E33 = (`modulos_qtd` 4 − 2) × R$ 75.000 |

Isso reconcilia os R$ 0,99 mi (plataforma + os 4 conectores, sem operação) com os R$ 0,91 mi do pedido, que no deck
final apareciam sem ponte. Uma linha por degrau do porquê: quem, quantos meses, o que entrega (de
`docs/custos-estimados.txt`).

**Bloqueado por:** A02

**Status:** done

- [x] Novas células na aba "Resumo para slides" apontando para as fórmulas acima (sem digitar valor), e `N()` para cada número.
- [x] Se uma premissa mudar na planilha, a cascata muda sozinha ao regerar (`recalcular.py` → `exportar_resumo.py` → `gerar_apresentacao.js`).
- [x] `testar_consistencia.py` confere a soma da cascata = `piloto_tranche1`.
- [x] Título-conclusão (ex.: "O pedido paga o time que constrói e 3 meses de prova; o resto só vem com as metas").

Notas da execução: o título é o do storyboard ("O pedido paga a construção e 3 meses de prova"). O slide de custo em
36 meses foi para o Anexo H. Os rótulos do slide saem de células novas no fim da aba "Resumo para slides".
`testar_consistencia.py` agora tolera o Excel recusar o `Quit` depois de salvar a cópia.

# A06: Payback redesenhado (foco no base)

**O que construir:** o gráfico de resultado acumulado mostra o **cenário base na cor da marca** e os demais em cinza
claro, com rótulo direto no fim de cada linha (sem legenda) e anotação no cruzamento do zero ("se paga no mês 21; e se
paga mesmo com 15% de adoção"). O conservador sai deste slide e vai para o anexo, com a sensibilidade. Unificar o nome
"Base medido" × "Cenário baseado em dados simulados".

**Bloqueado por:** A02

**Status:** done

- [x] Uma cor de destaque só; vermelho fora do slide principal.
- [x] Margem de segurança (15% × 25%) como mensagem do slide.
- [x] Anexo com os 4 cenários e o tornado.

Notas da execução: os 4 cenários estão no Anexo I (novo) e o tornado segue no Anexo E. "se paga mesmo com 15% de
adoção" não foi usado (ver "Cuidados com números" no storyboard). O nome unificado no deck é "Base com dados
simulados"; a planilha mantém "Base medido" como nome interno.

# A07: Valor potencial com números

**O que construir:** o slide "Valor potencial" (hoje 4 caixas sem número) passa a mostrar **horas liberadas por mês e
R$ equivalentes** do piloto simulado (S09/S03), com o fluxograma do processo de maior ganho e o selo *simulado*. Um
número grande, uma frase e o contexto.

**Bloqueado por:** A02

**Status:** done

- [x] Números vêm do resumo exportado do sistema/Excel, com `N()`.
- [x] A correção declarado × medido aparece como prova de honestidade (uma linha), não como ressalva.

Notas da execução: as horas e o ganho são o mês (30 dias) de Finanças nas áreas do piloto, e o fluxograma é o de maior
ganho da tela de decisão; `exportar_fluxos.py` grava tudo em `fluxos.json`.

# A08: Arquitetura em tabela de blocos

**O que construir:** um slide de arquitetura que qualquer leitor entende: tabela de blocos com linhas
**Quem usa / O que faz / Como protege / Onde se mede** e colunas por módulo (Estúdio, Catálogo e escada de integração,
Runtime e roteador, Saúde e qualidade, Finanças e uso, Auditoria e recibo). Linguagem sem jargão; a tabela é a mesma de `docs/ARCHITECTURE.md`
(D02 do plano do piloto); detalhe técnico vai para o anexo.

**Bloqueado por:** A02

**Status:** done

- [x] Uma pessoa sem formação técnica explica o slide em 30 s (teste com alguém da equipe de Economia/Química).
- [x] No máximo 6 colunas × 4 linhas, ≤ 8 palavras por célula.

Notas da execução: o slide segue os 5 blocos de `ARCHITECTURE.md` (Criar, Executar, Ligar sistemas, Controlar,
Decidir), não os 6 módulos listados acima, e é gerado lendo a própria tabela da doc, que teve as células encurtadas. O
fluxo técnico foi para o Anexo J. O teste de 30 s foi feito pela equipe em 29/11/2026: a tabela foi entendida.

# A09: Slides do produto novo (qualidade, recibo, escada, onboarding)

**O que construir:** um slide para cada resposta nova à banca, cada um em 3 a 5 passos e com print de S11 (plano do piloto):
1. **Qualidade e uso:** avaliação → amostra → nota por versão → alerta → correção; adoção semanal por área.
2. **Recibo de decisão:** "em que o agente se baseou" em passos, ligado à trilha encadeada.
3. **Escada de integração:** os 5 degraus com risco e quem aprova (resposta a "sistemas não homologáveis").
4. **Onboarding:** documentação + treinamento estruturado + interface com guias (trilha de D03 e S08 do plano do piloto) + embaixadores.

**Bloqueado por:** A02

**Status:** done

- [x] Cada slide com título-conclusão e ≤ 5 passos.
- [x] Prints atualizados por `capturar_telas.py`, não editados à mão.
- [x] Atrito do piloto (agente reprovado e corrigido) contado como prova da governança.

Notas da execução: usados os prints 22, 24, 25, 26 e 27 do S11 sem recapturar (a interface não mudou depois deles); o
deck só recorta o trecho. Notas por versão e degraus vêm do sistema, via `exportar_fluxos.py`. A ordem segue o
storyboard: recibo, qualidade, escada, onboarding.

# A10: Tela de decisão e o pedido

**O que construir:** o fechamento usa o print da tela de decisão do mês 9 (S10) para mostrar **como o board vai
decidir a tranche 2**, e o slide do pedido traz as metas de saída idênticas às da tela (mesmos nomes e limiares).

**Bloqueado por:** A05, A07

**Status:** done

- [x] Metas do slide = metas da tela = metas do `REQUIREMENTS.md` (conferido em DS02 e DS03).
- [x] Big Idea retorna no último slide (fecha o arco).

Notas da execução: **corrigido depois:** a escalada de Prevenção a Fraudes mudava com o dia da semana. O histórico da
demo (`seed/historico.py`) passou a contar dias úteis, e o dia ruim da triagem foi recalibrado (20% de escalada). O
resultado é o mesmo nos sete dias: Fraudes 7%, "estender 1 mês". Os prints 22 a 28 foram recapturados num banco
temporário.

---

# A11: Regerar, conferir e ensaiar

**O que construir:** regerar tudo e conferir: `recalcular.py` → `exportar_resumo.py` → `gerar_apresentacao.js`;
`testar_consistencia.py`; exportar PDF; revisão visual slide a slide (texto estourando, contraste, contador); ensaio
cronometrado.

**Bloqueado por:** A03, A04, A06, A08, A09, A10

**Status:** done

- [x] `testar_consistencia.py` verde (tolerância de R$ 1).
- [x] `checagem-numeros.md` sem número órfão.
- [x] PDF exportado e conferido página a página (imagem de cada slide revisada).
- [x] Ensaio entre 8 e 10 min, com o vídeo de reserva atualizado (`gravar_gifs.py`).

Notas da execução: PDF em `entregaveis/apresentacao.pdf` (34 páginas, conferidas). Os prints dos slides 8, 11 e 16 eram da
versão 7.0 e foram recapturados (`capturar_telas.py deck`). O roteiro da demo nas notas foi corrigido e percorrido na
tela. Sem registro de origem ficam só numeração de passos, anos, datas, "n8n" e o horizonte de 36 meses.
O vídeo de reserva foi regravado (13 GIFs em `entregaveis/gifs/`, fora do Git; os da demo são o 02 e o 04; os antigos
estão em `gifs/anteriores/`). As notas somam 9 min 25 s.
**Corrigido depois:** com o piloto simulado, “Resposta a dúvidas de lojistas” passava do orçamento do mês e era
bloqueado. O piloto agora revisa o orçamento (volta a 88%), pela mesma função da tela. No dia 1º do mês o corte ainda
chega em poucas execuções, com ou sem piloto, porque o gasto do mês é quase zero.
**Ensaio parcial (29/11/2026, informado pela equipe):** 4 min de fala, sem a demo. Com o protótipo rodando a equipe
estima 8 min 30 s. O ticket foi fechado a pedido da equipe com essa estimativa: o pitch com a demo não foi cronometrado.
**Corrigido depois:** a imagem do Anexo G (`telas/fluxo-suporte.png`) dizia "Mariana" onde é Marina.
**Para a equipe:** o Painel
(slide 16) projeta payback no mês 23 com o histórico da demo; o deck usa o mês 21 das premissas.

---

# Ajustes de documentação

# DS01: LEIA-ME dos entregáveis e ENSAIO-GERAL

**O que construir:** `entregaveis/LEIA-ME.md` atualizado: estrutura do deck nova (número de slides e anexos), abas e
células novas do Excel (cascata de A05), de onde vêm as telas (`capturar_telas.py` na 8.4.0), versão 8.4.0; sai o
aviso "gerados na v7". O resumo de números passa a liderar pelo base e pela margem de segurança (15% × 25%), com o
conservador citado depois, como no deck. `docs/ENSAIO-GERAL.md` com o roteiro do pitch novo: storyboard de A02
(`docs/STORYBOARD.md`), falas e tempos por slide, checklist de véspera incluindo "Simular os 3 meses do piloto" e a
tela de decisão, e o vídeo de reserva atualizado.

**Bloqueado por:** A11

**Status:** done

- [x] Ordem dos slides no ENSAIO = ordem do deck gerado; tempos somam 8–10 min.
- [x] Falas sem número que não esteja no deck.
- [x] `docs/STORYBOARD.md` linkado do ENSAIO e do LEIA-ME dos entregáveis.

# DS02: Docs que citam o deck, os números ou as fontes

**O que construir:** alinhar o resto das docs ao que o deck passou a dizer:
- `README.md` e `LEIA-ME.md` (raiz): seção dos entregáveis com a estrutura nova do deck e a frase de preço explicada
  (cascata: plataforma + 2 conectores + 3 meses de piloto = tranche 1; conectores restantes na tranche 2); tirar
  formulações defensivas que o deck abandonou.
- `docs/ARCHITECTURE.md`: a tabela de blocos é a mesma do slide de A08 (uma fonte só; se divergir, o slide segue a doc).
- `docs/REQUIREMENTS.md`: metas de saída idênticas às de A10 e da tela de decisão (S10).
- Fontes: as referências de mercado de A03 também em `entregaveis/LEIA-ME.md` (seção Fontes, com data de conferência);
  `docs/custos-estimados.txt` com a origem de cada degrau da cascata, se faltar.
- Anexo C (declaração de uso de IA) atualizado se o processo de produção dos slides mudou.

**Bloqueado por:** A03, A05, A08, A10

**Status:** done

- [x] Busca por "0,99", "0,91", "908", "1% a 4%", "só 1%" e "conservador" nas docs: cada ocorrência coerente com o deck.
- [x] Busca por "v7" e "20 slides"/"17 slides" nas docs dos entregáveis: nada desatualizado.
- [x] Links internos válidos.

# DS03: Validação dos números do deck nas docs

**O que construir:** estender o `backend/tests/test_docs.py` (D04 do plano do piloto) com:
- payback, VPL, TIR e o pedido da tranche 1 citados em `entregaveis/LEIA-ME.md` e no README batem com
  `calculadora.projetar()` / `resumo.json`;
- a soma da cascata em `resumo.json` = `piloto_tranche1`;
- toda tela citada em `gerar_apresentacao.js` existe em `entregaveis/telas/`.

**Bloqueado por:** DS01, DS02

**Status:** done

- [x] Teste verde e falhando de propósito quando se muda um número no LEIA-ME (conferido uma vez).
- [x] Checklist manual abaixo preenchido.

### Checklist manual final

- [x] Cada item da tabela "Feedback → tickets" tem entrega visível no deck e nas docs.
- [x] Deck, tela de decisão e `REQUIREMENTS.md` usam as mesmas metas de saída.
- [x] Nenhuma referência de mercado sem fonte no Anexo B.
- [x] PDF exportado conferido página a página; contador correto.
- [x] Aviso de protótipo acadêmico e "não é um produto da Stone" mantidos.

Notas da execução: o teste falhou como devia ao trocar o VPL no `entregaveis/LEIA-ME.md` e a tranche 1 no README. O
checklist foi conferido nas imagens dos 34 slides, exportadas pelo PowerPoint do mesmo `.pptx` do PDF, e no texto do PDF
(aviso em todas as páginas). O teste de 30 s do slide 7 (A08) foi feito depois, pela equipe.
