# Plano: piloto simulado com atrito (sistema e documentação)

Base: `main` em `92a728e` (versão 8.3.1). **Um branch só para o plano inteiro** (`v8-piloto-simulado`), um commit por
ticket; não crie branch nem PR por ticket (vale no lugar do `docs/AGENTS.md` §4). Este plano fecha como **8.4.0**.
Continuação: [`PLANO-SLIDES-PILOTO.md`](PLANO-SLIDES-PILOTO.md) (slides e docs dos entregáveis), que só começa
depois deste plano `done`.

## Como rodar este plano num chat

Cole no chat (Claude Code, na raiz `v8/stoneFalcon`):

> Leia `docs/PLANO-PILOTO-SIMULADO.md` e `docs/AGENTS.md`. Pegue o **primeiro ticket `todo` da tabela Resumo cujos
> bloqueios estejam todos `done`**, implemente, rode as checagens do ticket, marque os itens `[x]`, mude o status para
> `done` e faça um commit `<ID>: <título>` no branch `v8-piloto-simulado` (o mesmo para todos os tickets). Pare e me
> mostre o resultado antes do próximo ticket.

Regras para quem executa:

- **Ordem:** sistema (S01–S11) e depois docs (D01–D04). D04 roda por último.
- **Checagens de todo ticket de sistema:** `cd backend && MODO_SIMULADO=1 uv run pytest -q` e `cd frontend && npm run build` verdes
  (as mesmas da CI; ver `docs/AGENTS.md` §3). S11 roda também `python scripts/verifica_versao.py`.
  Ticket que muda a interface também confere a tela no navegador (preview `iniciar.bat`, porta 8765).
- **Não invente número.** Todo número novo na interface tem origem: *medido*, *estimado*, *premissa*, *hipótese* ou
  *simulado* (novo, ver S09).
- Mantenha o tom dos docs: português, frases curtas, sem marca da Stone, aviso de protótipo acadêmico.
- Se um ticket ficar grande demais para um commit, divida em `S01a`, `S01b`… nesta tabela antes de começar.

## Contexto

Feedback da banca (apresentação final, 25 págs., nov/2026) e decisões do brainstorm:

- O próximo marco é um **piloto simulado no protótipo** (Atendimento e Risco, 3 meses, decisão no mês 9), **com
  atrito**: painel sintético todo verde parece inventado; a governança convence quando pega algo errado. *Pitch
  otimista, produto honesto.*
- **AS IS hoje é uma lista** (`roteiros/criadores.py`: `as_is.passos` são strings e `as_is.minutos` é um total
  "hipótese"); o TO BE é o processo de blocos (`processos/blueprint.py`). O cartão AS IS × TO BE do roteiro mostra os
  5 critérios, mas não o fluxo.
- **"Como o agente decidiu" já existe por passo** (`llm/roteador.py` → `registro["balanceador"]`, `motivos_modelo`),
  e a trilha encadeada (`audit/trilha.py`) prova *o que* aconteceu. Falta juntar o *porquê* da execução inteira.
- **Não há avaliação de qualidade** dos retornos (só escalada/falha) nem **uso por pessoa** (adoção semanal é a meta
  de saída nº 1).
- `ArquivoPlugin` e `PedidoPlugin` já cobrem parte da integração com sistemas fora do catálogo, mas isso não aparece
  como caminho oficial.

### Feedback → tickets

Os itens só de apresentação (precificação, narrativa otimista, referências de mercado, arquitetura em tabela) estão
no plano dos slides.

| Feedback da banca | Sistema | Docs |
|---|---|---|
| Fluxograma AS IS × TO BE (sistema e apresentação) | S01, S02, S03 | D01 |
| Controle de uso (quantidade) e qualidade (prompts e retornos) | S05, S06 | D02 |
| Narrativa otimista sem pior caso em tudo | S09 (o atrito fica no produto, não no pitch) | — |
| Storytelling com dados (livro) na UI C-Level | S10 | D02 (DESIGN) |
| Ideias complexas em bullets e passos bem determinados | S02, S08 | D03 |
| Arquitetura simples para qualquer leitor (tabela com blocos) | — | D02 (base do slide) |
| Aprendizado guiado (docs + treinamento + interface com guias) | S08 | D03 |
| Integrar sistemas não homologáveis | S07 | D03 |
| Auditar agentes, artefatos e escolhas (baseadas em quê) | S04 | D02 |

## Resumo

| # | Ticket | Bloqueado por | Status |
|---|---|---|---|
| **Sistema** | | | |
| S01 | AS IS estruturado por passo (modelo de dados) | — | done |
| S02 | Fluxograma AS IS × TO BE na interface | S01 | done |
| S03 | Linha de base declarada × medida | S01 | done |
| S04 | Recibo de decisão da execução | — | done |
| S05 | Qualidade dos retornos: avaliação, amostra e nota | — | done |
| S06 | Uso e adoção por pessoa e por área | — | done |
| S07 | Escada de integração para sistemas fora do catálogo | — | done |
| S08 | Onboarding guiado na interface | S05 | done |
| S09 | Gerador do piloto simulado com atrito | S03, S04, S05, S06, S07 | done |
| S10 | Tela de decisão do mês 9 (C-Level, storytelling com dados) | S02, S09 | done |
| S11 | Roteiros, pitch e versão 8.4.0 | S08, S10 | done |
| **Documentação** | | | |
| D01 | README e LEIA-ME com o sistema novo e prints | S11 | done |
| D02 | ARCHITECTURE, REQUIREMENTS, DESIGN e AGENTS | S11 | done |
| D03 | Guias de onboarding, treinamento e integração | S07, S08 | done |
| D04 | Validação automática das docs | D01, D02, D03 | done |

Fronteira inicial: **S01, S04, S05, S06, S07**.

---

# Sistema

# S01: AS IS estruturado por passo (modelo de dados)

**O que construir:** o AS IS deixa de ser lista de strings e vira passos estruturados:
`{id, titulo, quem (papel), sistema, minutos, origem}` com `origem ∈ {declarado, medido, hipotese}`. O total
`as_is.minutos` passa a ser a soma dos passos (derivado, não digitado). No TO BE, cada `Bloco` do processo ganha
`substitui: list[str]` (ids dos passos AS IS que ele automatiza ou encurta). `ProcessoBlueprint.minutos_manual` passa a
vir do AS IS ligado (`roteiro_id`) quando houver; sem AS IS, mantém o valor digitado (compatível com processos antigos).

**Bloqueado por:** nenhum.

**Status:** done

- [x] Os roteiros de Marina, Rafael, Carla, Thiago, Lucas e Helena usam passos estruturados; a soma dos minutos bate com o total de hoje (8, 25, 10, 12…), sem mudar os números do cartão.
- [x] `Bloco.substitui` validado (só ids do AS IS ligado; vazio é válido) e entra no diff de versões (`processos/diff.py`).
- [x] Processos dos roteiros marcam `substitui` nos blocos certos.
- [x] `minutos_manual` derivado do AS IS; Finanças e `medicao.py` com os mesmos números de antes (teste de regressão).
- [x] Banco antigo abre sem erro (migração leve ou default).

# S02: Fluxograma AS IS × TO BE na interface

**O que construir:** um componente de fluxograma lado a lado (raia AS IS em cinza, raia TO BE com blocos do agente em
verde, aprovação humana e condição com o mesmo ícone do editor). Linhas ligam cada passo AS IS ao bloco que o
substitui (`substitui`). Cada passo mostra minutos e origem; o rodapé mostra **o delta** (min/tarefa e % de tempo
liberado). Entra no lugar da lista em `RoteiroPagina.tsx` (cartão "Medir"), em `ProcessoDetalhe.tsx` (aba "Antes e
depois") e é reutilizado em S10. Passos em português curto (≤ 6 palavras), no máximo 8 por raia.

**Bloqueado por:** S01

**Status:** done

- [x] Componente único (ex.: `components/FluxoAntesDepois.tsx`), sem dependência nova; reaproveita os ícones dos blocos (`NomeIcone`, `PaletaBlocos`).
- [x] Passo AS IS sem bloco correspondente aparece como "continua humano"; bloco TO BE sem passo AS IS aparece como "novo controle" (ex.: mascaramento, aprovação).
- [x] Origem visível em cada número (selo *declarado*/*medido*/*hipótese*).
- [x] Legível em 1600×900 (tamanho dos prints) e no tema escuro; acessível por teclado e com texto alternativo.
- [x] Conferido no navegador para os quatro processos dos roteiros.

# S03: Linha de base declarada × medida

**O que construir:** cada passo AS IS pode ter dois valores: o **declarado** (o que a persona diz) e o **medido**
(amostra cronometrada; no piloto simulado, vem de S09). Quando há medido, ele vale para o ROI e a interface mostra a
correção ("declarado 12 min → medido 9 min: ROI recalculado para baixo"). A calculadora e o resumo de Finanças usam o
medido quando houver (`finance/resumo.py`, `api/financas.py`).

**Bloqueado por:** S01

**Status:** done

- [x] Campo `minutos_medido` opcional + `amostras` (n) por passo; origem do total vira *medido* só se todos os passos tiverem medição.
- [x] Finanças e o cartão AS IS × TO BE mostram "declarado × medido" lado a lado quando diferem.
- [x] Teste: processo com medido < declarado reduz `horas_liberadas` e o ROI na proporção certa.
- [x] Sem medição, nada muda (regressão dos 808+ testes).

# S04: Recibo de decisão da execução

**O que construir:** um "recibo" por execução que responde **em que o agente se baseou**, montado do que já existe:
versão do agente/processo (e hash do blueprint executado), entradas já mascaradas, por passo: modelo escolhido e
motivos (`registro["balanceador"]`, `motivos_modelo`), ferramentas chamadas com a permissão que liberou (pessoa que
disparou, classificação do dado), regras de condição avaliadas com o valor visto, aprovação humana (quem, quando,
decisão), guardrails acionados (quantos marcadores). Endpoint `GET /api/v1/execucoes/{id}/recibo`; o hash do recibo
entra no evento de conclusão da trilha, então alterar o recibo quebra a cadeia. Na interface: aba **"Por quê"** em
`ExecucaoDetalhe.tsx`, em passos numerados, e link a partir de cada evento de execução em `Auditoria.tsx`.

**Bloqueado por:** nenhum.

**Status:** done

- [x] Recibo derivado (sem duplicar dados no banco), exceto o hash gravado na trilha.
- [x] Nenhum dado pessoal no recibo: só marcadores (teste com CPF/cartão na entrada).
- [x] `trilha.verificar` acusa recibo adulterado (teste).
- [x] Execução de processo com condição e aprovação mostra a regra avaliada e quem aprovou.
- [x] Exportar o recibo (JSON e versão imprimível) para auditoria externa.

# S05: Qualidade dos retornos: avaliação, amostra e nota

**O que construir:** quem executou avalia o retorno com 👍/👎 e motivo (lista fixa: *errado*, *incompleto*, *tom*,
*demorou*, *outro*). Toda semana o dono do agente/processo recebe uma **amostra** de até 20 execuções concluídas para
revisar (aprovar/reprovar com motivo). A **nota de qualidade** (taxa de 👍 + revisões aprovadas, ponderadas) aparece
por **versão** e entra na nota de Saúde (`observability/alertas.py: score`). Nova regra de alerta, a 6ª:
`qualidade_baixa` (ex.: ≥ 30% de 👎 nas últimas 20 avaliações), que fecha sozinha quando a nova versão melhora.

**Bloqueado por:** nenhum.

**Status:** done

- [x] Modelo `Avaliacao` (execução, pessoa, nota, motivo, quando) e evento na trilha.
- [x] Só quem executou (ou o dono, na amostra) avalia; uma avaliação por pessoa por execução.
- [x] Nota por versão: mostrar que a v2 corrigiu a v1 (usado em S09).
- [x] Regra `qualidade_baixa` com teste de abrir e fechar; ação de tratamento "Abrir no Estúdio para corrigir" (padrão de `observability/tratamento.py`).
- [x] Saúde explica a nota em uma linha ("qualidade 62/100: 7 de 20 avaliações negativas, motivo mais comum: *errado*").

# S06: Uso e adoção por pessoa e por área

**O que construir:** visão de uso para o CoE e para o dono da área: usuários ativos por semana ÷ elegíveis
(**a meta de saída nº 1**), execuções e custo por pessoa e por área, criadores ativos, top agentes/processos. Cota por
área = o orçamento com corte que já existe, agora visível nessa mesma tela. Entra em `Financas.tsx` (aba "Uso") ou no
`Painel.tsx`, sem página nova se couber.

**Bloqueado por:** nenhum.

**Status:** done

- [x] Número de elegíveis por área vem do cadastro (`api/cadastros.py`/seed), não digitado na tela.
- [x] Adoção semanal com a linha da meta (25%) e do equilíbrio (15%), cores conforme S10.
- [x] Visibilidade respeita `runtime/visibilidade.py` (pessoa comum vê só o próprio uso; CoE vê tudo).
- [x] Teste da agregação semanal com histórico sintético.

# S07: Escada de integração para sistemas fora do catálogo

**O que construir:** cada plugin/conector ganha um **degrau** de integração, do mais governado ao mais frágil:
1. **API** oficial; 2. **n8n**; 3. **arquivo/planilha** (`ArquivoPlugin`); 4. **pedido humano** (`PedidoPlugin`:
alguém da área executa e devolve); 5. **RPA** (só documentado, fora do protótipo). Cada degrau tem nível de risco,
quem aprova e o que muda na Saúde. No catálogo e no Mapa de IA o degrau aparece como selo. Quando o criador precisa de
um sistema que não existe no catálogo, o Estúdio oferece "Pedir integração", que abre um pedido para o CoE já com o
degrau sugerido.

**Bloqueado por:** nenhum.

**Status:** done

- [x] Campo `degrau` nos plugins (default pelo tipo atual), selo no Catálogo e no Mapa de IA.
- [x] Fluxo "Pedir integração" reusa `pedido_pendente`/`validar_pedido` (`plugins/`), sem modelo novo se der.
- [x] Degraus 3 e 4 mostram aviso de risco e pedem confirmação do dono para dado confidencial.
- [x] Teste: plugin de degrau 4 não pode ser usado por agente de risco alto sem aprovação humana no processo.

# S08: Onboarding guiado na interface

**O que construir:** cartão **"Primeiros passos"** no Início, por perfil, com 5 passos e progresso salvo:
escolher um modelo da galeria → testar no sandbox → publicar → ver o custo da execução → avaliar o retorno (S05).
Estados vazios das páginas (Agentes, Processos, Alertas, Finanças) ganham uma frase do que fazer e um botão. Concluir a
trilha dá feedback visual (falcão animado já existe). Mede **tempo até o primeiro agente publicado** por pessoa (entra
em S06). Links "Saiba mais" apontam para os guias de D03. O roteiro guiado da demo continua separado (é demonstração;
isto é onboarding).

**Bloqueado por:** S05

**Status:** done

- [x] Progresso por persona persistido no banco (não em `localStorage`), zerado por "Reiniciar a demo".
- [x] Cada passo detecta a conclusão pelo que aconteceu de fato (evento na trilha), não por clique em "feito".
- [x] Estados vazios com texto curto e ação; conferidos no navegador.
- [x] Tempo até o primeiro agente aparece em S06.

# S09: Gerador do piloto simulado com atrito

**O que construir:** um cenário "Piloto simulado" (Atendimento e Risco, 3 meses) gerado de forma determinística a
partir do histórico sintético (`seed/historico.py`), com origem **simulado** em todo número. Quatro atritos que a
plataforma resolve na tela:

1. **Viés do AS IS:** um processo declarado (ex.: Thiago, 12 min) tem amostra medida menor (ex.: 9 min); o ROI cai e
   a interface mostra a correção (S03).
2. **Agente reprova e é corrigido:** um agente de Risco acumula 👎 (S05), abre `qualidade_baixa`, a nota de Saúde
   cai, o dono publica a v2 e a nota volta; o recibo (S04) da v1 × v2 mostra o que mudou na base da decisão.
3. **Sistema fora do catálogo:** Atendimento pede uma planilha interna, que entra pelo degrau 3 (S07) com risco
   visível.
4. **Adoção em curva:** Atendimento passa da meta (≥ 25%); Risco fica em ~18% (abaixo da meta, acima do equilíbrio
   de 15%) (S06).

Ativado por um botão do CoE ("Simular os 3 meses do piloto") e desfeito por "Reiniciar a demo". Selo
"Piloto simulado" em toda tela que mostra esses dados.

**Bloqueado por:** S03, S04, S05, S06, S07

**Status:** done

- [x] Mesma semente → mesmos números (teste de determinismo).
- [x] Cada atrito tem teste que confere o estado final (alerta fechado, v2 publicada, degrau 3, adoção por área).
- [x] Nenhum número sem origem; selo visível nas telas afetadas.
- [x] Reinício volta ao estado da 8.3.1 (teste de reinício existente continua verde).

# S10: Tela de decisão do mês 9 (C-Level, storytelling com dados)

**O que construir:** uma página para o board (Helena/CoE), seguindo *Storytelling with Data*: **contexto → conflito
→ recomendação**. Topo com a Big Idea ("A Stone pode democratizar a IA sem descentralizar o controle") e a frase-
conclusão do piloto. As 4 metas de saída (adoção, ganho de tempo, qualidade, segurança) em semáforo contra meta e
equilíbrio. Um gráfico só por mensagem, com **a série principal na cor da marca e o resto em cinza**, rótulo direto
(sem legenda), anotação no ponto que importa. O fluxograma AS IS × TO BE (S02) do processo de maior ganho. A
**recomendação** é gerada por regra a partir das metas (ex.: "Escalar Atendimento; estender o piloto de Risco por 1
mês") e cita os números que a sustentam.

**Bloqueado por:** S02, S09

**Status:** done

- [x] Título de cada bloco é uma conclusão ("Atendimento passou da meta"), não um rótulo ("Adoção").
- [x] Regras de recomendação testadas para os 3 casos: todas as metas, meta parcial, abaixo do equilíbrio.
- [x] Sem gráfico de pizza, sem 3D, sem legenda separada; vermelho só para o que pede ação.
- [x] Exportável como print 1600×900 (usado em A10).
- [x] Visível só para o CoE/board (matriz de acesso atualizada em `test_acesso.py`).

# S11: Roteiros, pitch e versão 8.4.0

**O que construir:** o roteiro da Helena e o pitch v8 passam pelo piloto simulado e terminam na tela de decisão; os
roteiros das outras personas mostram o fluxograma no cartão "Medir" e uma avaliação 👍/👎. Versão 8.4.0 em
`backend/app/core/versao.py` (fonte única) e nos arquivos que a repetem (`manifest.json`, `pyproject.toml`,
`package.json`); `scripts/verifica_versao.py` verde.

**Bloqueado por:** S08, S10

**Status:** done

- [x] `test_roteiros.py`, `test_pitch.py`, `test_acesso.py` e `test_matriz_v7.py` atualizados e verdes.
- [x] Os seis roteiros e o pitch passam de ponta a ponta no navegador, sem chave e sem internet. (Os passos da extensão, que abrem fora do app, não foram conferidos.)
- [x] `capturar_telas.py` captura as telas novas (fluxograma, recibo, qualidade, uso, escada, primeiros passos, tela de decisão) em `entregaveis/telas/` e `docs/prints/`.

---

# Documentação

# D01: README e LEIA-ME com o sistema novo e prints

**O que construir:** `README.md` (vitrine com prints) e `LEIA-ME.md` (raiz, guia completo) descrevem as novidades da
8.4.0: fluxograma AS IS × TO BE, linha de base declarada × medida, recibo de decisão, qualidade, uso e adoção, escada de
integração, primeiros passos, piloto simulado e tela de decisão. Prints novos em `docs/prints/` (numeração contínua).
Tabela de personas atualizada (o cartão "Medir" agora é fluxograma).

**Bloqueado por:** S11

**Status:** done

- [x] Toda funcionalidade citada existe e foi vista no navegador na 8.4.0.
- [x] Versão, contagem de testes e números (payback, VPL, TIR) iguais aos atuais.
- [x] Prints referenciados existem.

# D02: ARCHITECTURE, REQUIREMENTS, DESIGN e AGENTS

**O que construir:**
- `ARCHITECTURE.md`: módulos novos (avaliação, recibo, uso, degrau, piloto simulado, tela de decisão) e uma tabela de blocos (Quem usa / O que faz / Como protege / Onde se mede × módulos) como visão geral, em linguagem sem jargão; o slide de arquitetura do plano dos slides reaproveita essa tabela.
- `REQUIREMENTS.md`: requisitos novos rastreados até o feedback (tabela "Feedback → tickets" deste plano) e as metas de saída.
- `DESIGN.md`: regras de storytelling com dados para telas C-Level (cor de foco, cinza de contexto, título-conclusão, sem legenda separada, selo de origem).
- `AGENTS.md`: comandos e convenções novas (selo *simulado*, regra 6, onde fica o gerador do piloto).

**Bloqueado por:** S11

**Status:** done

- [x] Nenhuma seção descreve comportamento que mudou sem atualizar (busca por "5 regras", "lista AS IS", "808 testes").
- [x] Links internos válidos.

# D03: Guias de onboarding, treinamento e integração

**O que construir:** os três documentos que a banca pediu como parte do aprendizado guiado, curtos e em passos:
- `docs/GUIA-CRIADOR.md`: do primeiro agente à publicação, espelhando os 5 passos do cartão "Primeiros passos" (S08).
- `docs/TREINAMENTO.md`: trilha estruturada em módulos (1. usar um agente; 2. criar um trabalhador; 3. montar um processo; 4. governança, qualidade e custo; 5. formação de embaixadores), com objetivo, duração e exercício no protótipo.
- `docs/INTEGRACAO.md`: a escada de integração (S07) para sistemas pequenos, privados ou sem API: como escolher o degrau, riscos, quem aprova, o que pedir ao CoE.

**Bloqueado por:** S07, S08

**Status:** done

- [x] Os links "Saiba mais" da interface (S08) apontam para seções que existem.
- [x] Cada guia cabe em uma leitura de 10 min; passos numerados.

# D04: Validação automática das docs

**O que construir:** um teste curto (ex.: `backend/tests/test_docs.py`) que roda junto com o `pytest`:
- todo link relativo em `*.md` (raiz, `docs/`, `entregaveis/`) aponta para arquivo que existe;
- a versão de `backend/app/core/versao.py` aparece igual no README e no LEIA-ME;
- toda imagem referenciada existe.

O plano dos slides estende este teste (DS03) com os números do deck e dos entregáveis.

**Bloqueado por:** D01, D02, D03

**Status:** done

- [x] Teste verde e falhando de propósito quando se quebra um link (conferido uma vez).
- [x] Checklist manual abaixo preenchido.

### Checklist manual final

- [x] Cada item da tabela "Feedback → tickets" tem entrega visível no sistema e nas docs.
- [x] Os seis roteiros e o pitch rodam sem chave e sem internet. (Conferido no D04 por `test_roteiros.py` e `test_pitch.py`; o código não mudou desde a conferência no navegador do S11, que não cobriu os passos da extensão.)
- [x] Tela de decisão e `REQUIREMENTS.md` usam as mesmas metas de saída.
- [x] Aviso de protótipo acadêmico e "não é um produto da Stone" mantidos.
- [x] `PLANO-SLIDES-PILOTO.md` liberado: A01 pode começar.
