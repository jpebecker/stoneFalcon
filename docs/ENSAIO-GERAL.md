# Ensaio geral e roteiro do pitch (9 min 25 s)

Este arquivo (ticket 10 da v6, antes o 16 da v5) diz o que conferir antes de apresentar, como ensaiar e o que falar. **Na v6, quem apresenta Roteiros, Painel executivo e Perguntas da Ferramenta é a Helena**: as outras personas só iniciam o próprio roteiro pelo Início.

## 1. Teste automático dos roteiros (seis personas + o pitch v8)

```bash
cd backend && uv run pytest -q tests/test_roteiros.py tests/test_acesso.py tests/test_plugins.py
```

O teste percorre Marina, Rafael, Carla, Thiago, Lucas e Helena do início ao fim **pela API**, com as mesmas entradas que o roteiro mostra na tela, sem chave da API e sem internet. Para cada roteiro ele confere o agente montado, o teste no sandbox, a publicação (direta ou com revisão), a execução, o cartão AS IS × TO BE (cada número com a origem: medido, estimado, premissa ou hipótese) e de 3 a 5 Perguntas da Ferramenta por persona (só a Helena as lê). `test_acesso.py` confere a matriz de acesso para os seis perfis e `test_plugins.py` o marketplace. Também confere o reinício por roteiro, a busca por nome (lojista e colaborador), a sugestão da extensão e o helpdesk fictício. O conjunto todo: `uv run pytest -q` (874 testes na 8.4.0). O pitch v8 tem teste próprio (`tests/test_pitch.py`) e a matriz de acesso da v7 está em `tests/test_matriz_v7.py`.

## 2. Checklist antes de apresentar

**Na véspera**
- [ ] Deck regerado e conferido ([como regerar](../entregaveis/LEIA-ME.md#regerar)); PDF de reserva (`entregaveis/apresentacao.pdf`) exportado dele e copiado para o computador do palco. Versão com as fotos da equipe: `node gerar_apresentacao.js --com-fotos`.
- [ ] **Vídeo de reserva** da demo no computador do palco: `entregaveis/gifs/02-estudio-criar-agente.gif` e `04-execucao-confirmacao-humana.gif` (fora do Git; regravar com `entregaveis/gerador/gravar_gifs.py estudio execucao` se a tela mudou).
- [ ] Ensaio cronometrado do pitch inteiro, entre 8 e 10 min, com a demo.
- [ ] Como Helena: **Reiniciar a demo** → **Simular os 3 meses do piloto** → abrir **Decisão do piloto** e conferir que bate com o slide 21 (Atendimento pode escalar; Prevenção a Fraudes ainda não).
- [ ] Preços e dólar conferidos (`COTACAO_DOLAR` em `backend/app/core/config.py` e a tabela de preços em `backend/app/llm/precos.py`). O LEIA-ME diz a data da última conferência.
- [ ] `uv run pytest -q` passando (874 testes) e `npm run build` feito em `frontend` (o servidor serve `frontend/dist`).
- [ ] Decidir o modo: **simulado** (sem chave, resultado idêntico sempre, recomendado para o palco) ou **modelos reais** (chave em `backend/.env`, limite de gasto mensal definido). No modo real, se o serviço do modelo falhar (rede, limite), o passo usa a resposta pré-determinada e a tela mostra **“resposta de reserva”** (desligue com `STONEFALCON_RESERVA=0`); erro de chave ou de modelo escala em vez de fingir.
- [ ] Extensão carregada no Chrome (`chrome://extensions` → Modo do desenvolvedor → Carregar sem compactação → `extensao`) e conexão testada nas opções. Sem a extensão, a página `/demo/helpdesk` abre o mesmo painel sozinha (plano B).

**No dia**
- [ ] `iniciar.bat` (ou `sh iniciar.sh`) e abrir `http://localhost:8765`. O selo no topo diz o modo.
- [ ] Zoom do navegador em 100 a 110%, painel de roteiro visível na base, uma aba só para a plataforma e outra para o helpdesk.
- [ ] **Reiniciar apaga o banco, inclusive a auditoria.** No modo demonstração (padrão) qualquer perfil reinicia pelo roteiro; fora do palco, defina `STONEFALCON_DEMO=0` e só o CoE reinicia.
- [ ] **Antes do pitch**, como Helena: **Reiniciar a demo** → **Simular os 3 meses do piloto** (Início ou Decisão do piloto). Deixar abertas a tela de **Decisão do piloto** (para as perguntas) e o vídeo de reserva.
- [ ] Nos roteiros guiados não precisa “reiniciar a demo”: **cada roteiro reinicia a plataforma no estado exato dele** ao ser iniciado (e o botão “Reiniciar” da barra faz isso de novo no meio). “Reiniciar a demo” (Início da Helena) volta ao estado geral.
- [ ] Rodar a demo do slide 8 uma vez inteira antes de entrar; depois reiniciar e simular o piloto de novo.
- [ ] Nas perguntas, entre como **Helena**: Alt + B abre as Perguntas da Ferramenta de qualquer tela, só para ela. **Iniciar um roteiro guiado reinicia a plataforma** e apaga o piloto simulado.

## 3. Roteiro do pitch (9 min 25 s)

A história, a ordem e o que foi para os anexos estão em [STORYBOARD.md](STORYBOARD.md). O deck é [`entregaveis/apresentacao.pptx`](../entregaveis/apresentacao.pptx): 24 slides principais e 10 anexos (A1 a A10), que ficam para as perguntas.

| Slide | Título | Tempo | Começa em |
|---|---|---|---|
| 1 | A Stone pode democratizar a IA sem descentralizar o controle | 0:15 | 0:00 |
| 2 | A equipe PinkFalcon une informação, química e economia | 0:10 | 0:15 |
| 3 | A Stone fez da IA seu jeito de ser; agora toda área quer criar | 0:20 | 0:25 |
| 4 | A IA já é padrão e os agentes só começam: a hora de dar controle é agora | 0:20 | 0:45 |
| 5 | Sem plataforma, a pressa das áreas vira shadow IT | 0:20 | 1:05 |
| 6 | Low-code genérico solta a criação; o StoneFalcon também a controla | 0:20 | 1:25 |
| 7 | Cada módulo ajuda quem usa e protege quem responde | 0:25 | 1:45 |
| 8 | A pessoa da área cria e publica um agente em três passos (demo) | 1:15 (demo) | 2:10 |
| 9 | No RH, uma resposta pode cair de 10 min para cerca de 1 min | 0:20 | 3:25 |
| 10 | No suporte, responder um lojista pode cair de 7,2 para 1,4 min | 0:20 | 3:45 |
| 11 | A segurança vem de fábrica: o criador não configura nada | 0:20 | 4:05 |
| 12 | Todo resultado mostra em que o agente se baseou | 0:20 | 4:25 |
| 13 | A plataforma pega o agente ruim e o dono corrige | 0:25 | 4:45 |
| 14 | Todo sistema tem um caminho de entrada, com risco e aprovador | 0:20 | 5:10 |
| 15 | Quem nunca programou aprende fazendo, com guia na tela | 0:20 | 5:30 |
| 16 | A própria plataforma mede os cinco indicadores, por agente e por área | 0:20 | 5:50 |
| 17 | No piloto, duas áreas liberam 147 horas de trabalho por mês | 0:30 | 6:10 |
| 18 | O pedido paga a construção e 3 meses de prova | 0:30 | 6:40 |
| 19 | O investimento se paga no mês 21, com folga na adoção | 0:30 | 7:10 |
| 20 | Começamos em duas áreas e só ampliamos quando as metas passam | 0:25 | 7:40 |
| 21 | No mês 9, o board decide a escala olhando uma tela | 0:25 | 8:05 |
| 22 | Aprovem R$ 0,91 mi para construir e provar; a escala vem depois | 0:30 | 8:30 |
| 23 | A Stone pode democratizar a IA sem descentralizar o controle | 0:20 | 9:00 |
| 24 | Obrigado! Vamos às perguntas | 0:05 | 9:20 |
| | **Total** | **9:25** | |

### Falas

São as notas do apresentador do deck. Mudou uma nota em `gerar_apresentacao.js`, copie para cá. No slide 8 a nota é o passo a passo da demo, não texto para ler.

**1. A Stone pode democratizar a IA sem descentralizar o controle** (0:15)

> A Stone pode democratizar a IA sem descentralizar o controle. É isso que vamos mostrar. Somos o StoneFalcon, um protótipo acadêmico: pessoas e dados são fictícios.

**2. A equipe PinkFalcon une informação, química e economia** (0:10)

> Somos a PinkFalcon, da UFSC: Ciência da Informação, Química tecnológica e Economia.

**3. A Stone fez da IA seu jeito de ser; agora toda área quer criar** (0:20)

> Em 2023 nasceu a área de GenAI. Em 2025, IA virou pilar. Agora toda área quer os próprios agentes, sem esperar um AI Engineer. Fonte: desafio, seções 1 e 2.1.

**4. A IA já é padrão e os agentes só começam: a hora de dar controle é agora** (0:20)

> A IA já é padrão: 88% das organizações pesquisadas usam, mas agentes ainda são raros. Os incidentes documentados foram de 233 para 362. E a Gartner prevê que mais de 40% dos projetos de agentes serão cancelados até 2027. Quem começa agora precisa começar com controle.

**5. Sem plataforma, a pressa das áreas vira shadow IT** (0:20)

> Operações quer agilidade. Engenharia e Segurança não podem liberar acesso sem governança. A escala precisa fechar no custo e na segurança. Sem plataforma, cada área resolve por fora. Fonte: desafio, seção 2.1.

**6. Low-code genérico solta a criação; o StoneFalcon também a controla** (0:20)

> A criação continua livre, mas dentro da infraestrutura oficial: governança central, permissão de quem executa, dados mascarados e trilha. No protótipo, isso já funciona.

**7. Cada módulo ajuda quem usa e protege quem responde** (0:25)

> São cinco blocos. Quem conhece a tarefa cria o agente descrevendo em português. Na execução, dados pessoais são mascarados e ação sensível espera uma pessoa. Sistema novo entra por um caminho com risco e aprovador. Controle avisa, pausa e explica. E a decisão sai de custo, retorno e adoção. O detalhe técnico está no Anexo J.

**8. A pessoa da área cria e publica um agente em três passos (demo)** (1:15)

> Antes: Helena → Início → Reiniciar a demo → Simular os 3 meses do piloto. 1) Marina: Estúdio → exemplo 'Troca de maquininha com estoque' → Testar no sandbox (Padaria L1001, escolher o modelo, escrever o relato) → Publicar. 2) Rafael: Processos → Triagem de chargebacks → Eletrônicos Relâmpago (L1003) → Executar → Confirmar ação. Para mostrar o canvas deste slide: Estúdio → mesmo exemplo → Montar o processo, sem publicar. Se algo falhar, trocar para o vídeo.

**9. No RH, uma resposta pode cair de 10 min para cerca de 1 min** (0:20)

> O caso da Carla, no RH. Hoje são quatro passos; os 10 minutos são a hipótese declarada, ainda sem medição. Com o agente, a ficha, a política e a resposta viram três blocos; receber a pergunta continua humano. O depois é estimado do desenho do agente, mais a conferência humana, que é hipótese.

**10. No suporte, responder um lojista pode cair de 7,2 para 1,4 min** (0:20)

> O caso da Marina. A área declarou 8 minutos; o piloto simulado mede 7,2, e o retorno é recalculado para baixo. O depois é estimado do desenho do agente, mais a conferência humana, que é hipótese. Os números são os da tela Antes e depois.

**11. A segurança vem de fábrica: o criador não configura nada** (0:20)

> O criador não precisa lembrar de nada: dados pessoais viram marcadores, o agente usa a permissão de quem disparou, risco alto passa pela Segurança e a auditoria é encadeada. No print, a retenção de repasses espera o Rafael.

**12. Todo resultado mostra em que o agente se baseou** (0:20)

> Perguntaram baseado em quê o agente decide. Cada execução tem um recibo: quem disparou, qual versão, o que consultou, com que permissão e quem aprovou. Se alguém mexer no registro, a trilha acusa.

**13. A plataforma pega o agente ruim e o dono corrige** (0:25)

> Quem usa avalia, o dono revisa uma amostra e cada versão ganha nota. No piloto simulado a triagem de chargebacks foi mal: a nota era 43 de 100, o alerta abriu, o dono publicou outra versão, a nota foi a 87 e o alerta fechou. É a governança funcionando. A adoção aparece por área, toda semana.

**14. Todo sistema tem um caminho de entrada, com risco e aprovador** (0:20)

> E o sistema que não tem API? Entra por um degrau: API oficial, n8n, planilha ou pedido a uma pessoa, cada um com risco e aprovador. O último, robô de tela, está só documentado. Quanto mais frágil o caminho, mais controle.

**15. Quem nunca programou aprende fazendo, com guia na tela** (0:20)

> Como alguém que nunca programou aprende? Quatro apoios: o guia dentro do produto, uma trilha com exercícios, os primeiros passos e o roteiro guiado na tela, e um embaixador na área, que é um programa proposto.

**16. A própria plataforma mede os cinco indicadores, por agente e por área** (0:20)

> Os cinco critérios, com os nomes exatos: tempo de execução, custo operacional, produtividade, taxa de erros e ROI, por agente e por área. Na imagem, os números vêm do histórico simulado; no piloto, viram medição. Se perguntarem: o painel projeta payback no mês 23 porque usa o tempo e o custo do histórico; o deck usa as premissas da equipe, mês 21. O roteador ali economiza 38%; a planilha calcula 70% no mix de agentes da demo.

**17. No piloto, duas áreas liberam 147 horas de trabalho por mês** (0:30)

> Num mês do piloto simulado, as duas áreas liberam 147 horas. O ganho conta 50% desse tempo, a R$ 45,00 a hora. O maior ganho é a Triagem de chargebacks. E a conta se corrige: a área declarou 25 minutos, o piloto mede 22. O piloto é pequeno de propósito; o retorno vem da escala.

**18. O pedido paga a construção e 3 meses de prova** (0:30)

> Pedimos R$ 0,91 mi. São R$ 690 mil para o time construir a plataforma, R$ 150 mil em 2 conectores e R$ 68,7 mil para operar o piloto. Os outros R$ 150 mil só saem se as metas passarem.

**19. O investimento se paga no mês 21, com folga na adoção** (0:30)

> No cenário base, o acumulado vira positivo no mês 21, com VPL de R$ 0,77 mi e TIR de 57%. E há folga: a premissa é 25% de adoção e o equilíbrio é perto de 15%. Com os tempos e custos estimados no protótipo, cai para o mês 17. Se perguntarem: o conservador está no Anexo I, e o que move o resultado, no Anexo E. O modelo põe o investimento no mês 0 e o benefício desde o mês 1.

**20. Começamos em duas áreas e só ampliamos quando as metas passam** (0:25)

> O piloto é em Atendimento e Prevenção a Fraudes, por 3 meses, com dois conectores. Se as metas passarem, vamos área a área, com embaixadores. No fim, o CoE de IA mantém catálogo, revisões e orçamento.

**21. No mês 9, o board decide a escala olhando uma tela** (0:25)

> No mês 9, o board abre esta tela: quatro metas por área, com os mesmos limiares do pedido. A tarefa precisa medir pelo menos o alvo em minutos à mão para o ganho pagar a conta. No piloto simulado, o Atendimento já pode escalar e Prevenção a Fraudes ainda não. A escala segue o número, área por área.

**22. Aprovem R$ 0,91 mi para construir e provar; a escala vem depois** (0:30)

> Pedimos R$ 0,91 mi: construir a plataforma, entregar dois conectores e operar 3 meses de piloto. A escala só vem com as quatro metas que vocês acabaram de ver na tela.

**23. A Stone pode democratizar a IA sem descentralizar o controle** (0:20)

> A Stone pode democratizar a IA sem descentralizar o controle: autonomia para as áreas, governança institucional, escala acompanhada e investimento por etapas.

**24. Obrigado! Vamos às perguntas** (0:05)

> Obrigado. Vamos às perguntas.

## 3b. Roteiro guiado “Pitch v8” na plataforma (fora do pitch; ≈ 10 minutos)

Para uma demonstração estendida ou para responder perguntas.

Na aba **Roteiros** (como Helena) o cartão **Pitch v8** (selo “pitch”) inicia o roteiro `pitch`: ele reinicia a plataforma (com o plugin Arquivos e Planilhas
integrado e o Google Sheets e o Slack integrados pelo Thiago) e **troca de perfil sozinho** (Helena → Thiago → Helena → Lucas → Helena). Nada é digitado e não
precisa de chave nem de internet. A fala de cada passo marca com **[v8: …]** (ou **[v7: …]**) onde cada recurso aparece.

| Tempo | Perfil | Tela | Recurso | Plano B |
|---|---|---|---|---|
| 0:00 | Helena | Contexto do pitch | a dor: o CoE não enxerga o que os times criam | — |
| 0:40 | Helena | Tela de entrada | **seletor radial** (mouse, setas e Enter) | em tela estreita vira grade de cartões; “Reiniciar” da barra volta |
| 1:20 | Thiago | Estúdio com a planilha como fonte | **agente trabalhador** (uma tarefa só) | a planilha **já é a local** (sem internet) |
| 2:20 | Thiago | “Transformar em processo” e publicar | **processo de blocos** (dados em paralelo, agente, chamado, aviso) | sem a extensão, o Estúdio abre pelo roteiro |
| 3:20 | Thiago | Sandbox do processo: “Como o agente decidiu” | balanceador (v7) | o simulador responde igual sempre |
| 4:00 | Thiago | Página do processo: **Rotina** + Rodar agora | tarefa de rotina | o relógio da demo (+1 semana) dispara sem esperar |
| 4:45 | Thiago | Plugins → **Arquivos e Planilhas** | **plugin de verdade**: prévia, classificação, download | os arquivos já vêm semeados |
| 5:30 | Thiago | Plugins → **Crie o seu plugin** (pedido já preenchido) | rascunho genérico + comprar × construir | o rascunho é determinístico (igual sem chave) |
| 6:30 | Helena | Plugins → pedido do Thiago | **analista de IA** aprova com parecer | o parecer já vem preenchido |
| 7:15 | Lucas | Plugins → pedido (dado confidencial) | **quatro olhos**: aval da Segurança; plugin “interno · conceitual” publicado | idem |
| 7:45 | Helena | **Mapa de IA** | camada de processos com pulso | a linha do tempo ao lado mostra a execução com o selo “rotina” |
| 8:40 | Helena | Finanças | custo e ROI **por processo**, agentes por dentro, **Exportar para planilha** | histórico de demonstração já tem vários provedores |
| 9:30 | Helena | Cartão AS IS × TO BE do Thiago | a rotina semanal conta no ganho | — |

Atenção: **só o Claude roda de verdade; os outros provedores são simulados** (selo “simulado” em toda tela) e, entre os plugins, **só o Arquivos e Planilhas é de verdade**
(os plugins criados por pedido são “interno · conceitual”). O teste automático do roteiro é `tests/test_pitch.py` (e `tests/test_plugin_interno.py` para as aprovações).
O tempo acima é uma **estimativa por contagem de palavras e cliques** (a fala corrida soma menos de 5 min), ainda não cronometrada ao vivo.

### Checklist do fluxo v8 (antes de apresentar)
- [ ] `uv run pytest -q` verde e `npm run build` feito; versão **8.4.0** em `/api/v1/saude` e na extensão (`StoneFalcon 8.4`).
- [ ] Reiniciar a demo e conferir: o seletor radial abre com seis pessoas; Plugins mostra “Arquivos e Planilhas” com o selo **real**; Processos lista onze processos (a Helena e o Lucas têm o seu) e o sino de cada pessoa já traz alertas.
- [ ] Ensaiar uma vez, como Thiago: agente → processo → rotina → Arquivos e Planilhas (prévia e download) → “Crie o seu plugin”; depois, como Helena e Lucas, as duas aprovações.
- [ ] Em Finanças (Helena): custo por processo, a lista dos agentes dentro de um processo e **Exportar para planilha** (o arquivo novo aparece no plugin).
- [ ] **8.1, alertas:** como qualquer persona, abrir Alertas: o alerta do perfil já está lá (processo de dúvidas lento, triagem falhando, orçamento a 88%, estoque lento, transações fora para a Engenharia, custo a 88%); **Assumir** com uma nota e ver “em tratamento · por” em Saúde; usar a **ação** do alerta (pausar, abrir o processo, revisar o orçamento ou abrir o sistema em Saúde). Cada roteiro guiado traz o passo “veja e trate o seu alerta” e começa **sem** alertas.
- [ ] **8.2, o falcão:** entrar pela roda e ver o voo de boas-vindas até a marca do menu; como Marina, **Executar** um agente (o falcão paira ao lado de “Executando…” e voa até a aba Execuções, que acende por um instante); publicar no Estúdio (voa até Agentes); abrir uma lista vazia (Revisões, sem pendências) e ver o falcão parado; com o sistema em “reduzir movimento”, conferir que ele só aparece parado. Em erro ou bloqueio, nenhum falcão.
- [ ] **8.3:** o menu lateral em grupos (como Helena, todas as 14 abas alcançáveis sem rolar a página em 1366 × 768); o card “Seus alertas” no Início de cada persona; o alerta do processo compartilhado visível para Thiago e Lucas (assumir como Lucas e ver “em tratamento · por Lucas” como Thiago); como Marina, **Compartilhar** um processo com outra área e ver o selo do outro lado (lembre: os arquivos do processo não são compartilhados junto); o falcão no poleiro, a saudação ao entrar pela roda, um roteiro guiado com o falcão apontando cada controle e “Silenciar o falcão” no menu da pessoa.
- [ ] Perguntas da Ferramenta (Alt + B): as três novas do v8 (agentes × processos, o plugin é de verdade, como evitar clonar um fornecedor), cada uma com “Mostrar na tela”.
- [ ] Vindo da v7: remover a extensão antiga e carregar a pasta `extensao` de novo; o banco antigo abre sozinho (as tabelas e colunas novas são acrescentadas).

## 4. Plano B

| Problema | O que fazer |
|---|---|
| A demo do slide 8 falhou | Trocar para o vídeo de reserva (GIFs 02 e 04) e seguir a fala. |
| O PowerPoint não abre o deck | Apresentar pelo `entregaveis/apresentacao.pdf`. |
| A extensão não está instalada ou o Chrome bloqueou | Abra `/demo/helpdesk?chamado=4812&perfil=marina`: selecionar o texto mostra “Perguntar ao StoneFalcon” e abre o mesmo painel dentro da página. |
| A API da Anthropic falhou (modo real) | O passo usa a resposta de reserva e mostra o aviso; ou volte ao modo simulado removendo a chave do `.env`. |
| O roteiro ficou num estado estranho | **Reiniciar** na barra (apaga o que foi criado no roteiro e volta ao passo 1). |
| O servidor não responde | `iniciar.bat` de novo; o banco recria o estado inicial sozinho. |
| Pergunta fora do roteiro | Alt + B (como Helena), filtre por persona ou tema. |

## 5. O que o ensaio não cobre

- Os 9 min 25 s são a soma das notas. No ensaio de 29/11/2026 a fala sem a demo levou 4 min; com a demo a equipe estima 8 min 30 s, ainda sem cronometrar.
- A extensão no Chrome e no Edge **não foi exercitada nesta máquina por teste automático**: os arquivos foram checados (sintaxe e manifesto), e o painel foi testado no helpdesk fictício. Carregue-a uma vez antes de apresentar.
- Chamadas à API real da Anthropic (não havia chave).
- Os tempos AS IS continuam hipóteses: validar com pessoas da área é a pendência número um antes do pitch.
