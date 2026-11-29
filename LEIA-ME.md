# StoneFalcon

[![CI](https://github.com/jpebecker/stoneFalcon/actions/workflows/ci.yml/badge.svg)](https://github.com/jpebecker/stoneFalcon/actions/workflows/ci.yml)

**A fábrica governada de agentes de IA.** Qualquer colaborador descreve um processo em português e recebe um agente pronto, ligado só às ferramentas que o seu papel permite, com guardrails, monitoramento e custo sob controle. Engenharia e Segurança governam o catálogo, não cada agente.

> **Stone** (empresa patrocinadora) + **Falcon** (grupo PinkFalcon de empreendedorismo).
> Protótipo acadêmico (UFSC) para o desafio StoneLab. **Não é um produto da Stone.** Pessoas, áreas, lojistas e políticas são fictícios.

## Ligar no computador

Precisa do **Python 3.11+** e, só na primeira vez, do **Node.js LTS** (para compilar as telas).

- **Windows:** dois cliques em `iniciar.bat`.
- **Mac/Linux:** `sh iniciar.sh`.

**Atualizando de uma versão anterior (v7 ou antes):** é só rodar o script da versão nova na mesma pasta. Ele **recompila as telas** quando a versão ou o código delas mudou (por isso não abre mais as telas antigas) e **reinstala as dependências do back** quando o `backend/requirements.txt` mudou. As tabelas e colunas novas entram no banco sozinhas. **Atenção:** um banco de demonstração (`backend/dados`) semeado por uma versão antiga é **refeito ao ligar**, apagando execuções e trilha; para preservá-lo, ligue com `STONEFALCON_SEMEAR=0`. **Vindo da v7:** remova a extensão antiga em `chrome://extensions` e carregue a pasta `extensao` de novo (o Chrome guarda a versão antiga).

Mensagens claras em português para o que costuma dar errado: **Python abaixo de 3.11**, **Node.js ausente** (só quando falta compilar as telas) e **porta ocupada** (outra cópia aberta; use `STONEFALCON_PORTA=8766`). Variáveis opcionais: `STONEFALCON_PORTA` (padrão 8765), `STONEFALCON_SEM_NAVEGADOR=1` e, no Windows, `STONEFALCON_SEM_PAUSA=1`.

Abre em **http://localhost:8765**. Sem configuração nenhuma roda em **modo simulado**: sem chave, sem custo e sem internet. Runtime, guardrails, auditoria, alertas e custos funcionam como no modo real; só o texto produzido pelos modelos é de exemplo, e tokens e custos são estimados com a mesma régua.

### Modelos de verdade
1. Crie uma chave em https://platform.claude.com e **defina um limite de gasto mensal**.
2. Copie `backend/.env.exemplo` para `backend/.env` e preencha `ANTHROPIC_API_KEY`.
3. Ligue de novo. O selo no topo muda para **Modelos reais**.

Nunca coloque a chave no código, na extensão ou no Git (`.env` está no `.gitignore`).

### Desenvolvimento
```bash
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8765   # um processo só (sem --workers): os plugins integrados ficam num cache em memória
cd frontend && npm install && npm run dev        # http://localhost:5173 (repassa /api ao backend)
cd backend && uv run pytest -q                   # sem chave nem internet
```

### Extensão copiloto (Chrome/Edge)
> **Vinha da v7 (ou anterior)?** Remova a extensão antiga em `chrome://extensions` e carregue a pasta `extensao` de novo: o Chrome guarda a versão antiga até isso. Depois da troca, a página de extensões mostra **StoneFalcon 8.4** (versão 8.4.0).

`chrome://extensions` → Modo do desenvolvedor → **Carregar sem compactação** → pasta `extensao`. Na primeira vez abre uma tela de boas-vindas e testa a conexão com a plataforma (com diagnóstico: servidor desligado, endereço errado, demora). Depois:

- **Botão flutuante** “Perguntar ao StoneFalcon”: aparece só quando há texto selecionado.
- **Botão direito** sobre um texto: “StoneFalcon → Responder com: *agente*”, com os agentes que o seu perfil pode usar.
- **Painel lateral** em tema escuro: sugere o agente pelo trecho, preenche os campos que detectou (lojista citado, “eu mesmo” para colaborador), mostra os passos, pede a confirmação de ações sensíveis ali mesmo e guarda o histórico da sessão.
- A extensão não tem lógica nem chave: roda tudo na plataforma, com as permissões de quem está logado. Para ensaiar sem a extensão, abra `http://localhost:8765/demo/helpdesk`: um helpdesk fictício que abre o mesmo painel dentro da própria página.

## Como contribuir

- **Um ticket = um commit** num branch do plano (um PR por ticket também serve); os planos e os critérios de aceite ficam em [`docs/`](docs/) (o mais recente, da 8.4, é [PLANO-PILOTO-SIMULADO.md](docs/PLANO-PILOTO-SIMULADO.md); a lista completa está em [docs/AGENTS.md](docs/AGENTS.md)); o guia de trabalho é [docs/AGENTS.md](docs/AGENTS.md).
- **A esteira de CI** (`.github/workflows/ci.yml`) roda em todo PR e em `main` e precisa estar verde para juntar:
  1. **Back:** `pytest` em Python 3.11 e 3.14, em modo simulado (sem chave da API).
  2. **Front:** checagem de tipos e compilação de produção (`npm run build`).
  3. **Extensão:** manifesto válido e arquivos citados existem (`scripts/verifica_extensao.py`).
  4. **Versão:** extensão, API e front contam o mesmo número (`scripts/verifica_versao.py`; a fonte é `backend/app/core/versao.py`).
  5. **Scripts de início:** `iniciar.sh` no Ubuntu e `iniciar.bat` no Windows sobem a plataforma e respondem a versão em `/api/v1/saude` (`scripts/fumaca_iniciar.py`).
- Para rodar o mesmo na sua máquina: `cd backend && uv run pytest -q`, `cd frontend && npm run build` e `python scripts/verifica_extensao.py` e `python scripts/verifica_versao.py`.
- Configuração do repositório (feita no GitHub, fora do código): em *Settings → Branches*, proteger `main` exigindo os jobs da esteira verdes antes de juntar.

## O que o desafio pede e onde está

> O enunciado do desafio (`contexto-desafio.pdf`) e os critérios de avaliação são material do StoneLab e não estão neste repositório; a tabela resume o que eles pedem. O documento de custos da equipe está em [`docs/custos-estimados.txt`](docs/custos-estimados.txt).

| Requisito (contexto-desafio.pdf) | Como o StoneFalcon atende | Onde |
|---|---|---|
| Onboarding guiado | Descrição em português → agente montado (passos, ferramentas, modelo, risco, custo), explicado em linguagem simples, editável no canvas e testável no sandbox | Estúdio · `app/studio` |
| Integração segura de ferramentas | Catálogo governado; cada ferramenta tem classificação (pública → restrita) e áreas; roda com as permissões de **quem disparou** o agente; ações sensíveis pedem confirmação humana | Ferramentas · `app/tools` |
| Guardrails nativos e silenciosos | CPF, CNPJ, cartão, e-mail, telefone e segredos viram marcadores antes de qualquer modelo; o sistema interno recebe o dado real **só se a classificação dele cobrir a do sistema de onde o dado veio** (dado confidencial não vaza para uma ferramenta interna); saída limpa; conteúdo externo com cara de instrução é isolado | `app/guardrails`, `app/runtime` |
| Saúde e observabilidade | Métricas por agente e por sistema integrado, nota de saúde, regras de alerta ao dono de agentes e processos (falhas, lentidão, sistema fora, sistema lento, orçamento, provedor) que fecham sozinhas e podem ser **assumidas** e tratadas | Saúde, Alertas · `app/observability` |
| Rastreabilidade e ciclo de vida | Rascunho → revisão → publicado ⇄ pausado → depreciado; versões imutáveis com diff; revisão da Segurança (quatro olhos) para risco alto; pausa de emergência também barra ações já pendentes; trilha encadeada por hash | Agentes, Revisões, Auditoria · `app/agents`, `app/audit` |
| Gestão financeira | Custo por execução/agente/área/modelo, economia do roteador, retorno por agente, orçamento mensal com corte, calculadora (VPL, TIR, payback) | Finanças, Calculadora · `app/finance` |
| Agente: decisão, ferramentas, sequência/paralelo, raciocínio | Grafo de passos (paralelos rodam juntos), loop pensar → agir → observar com tool use, limites de passos e de custo, escalada segura para humano | `app/runtime` |
| Critérios de avaliação (tempo, custo, produtividade, erros, ROI) | Painel executivo com os 5, medidos nas execuções | Painel executivo |

## Novidades da 8.4

Respostas ao retorno da banca. Prints em [`docs/prints/`](docs/prints/) (22 a 28); o plano e os critérios, em [PLANO-PILOTO-SIMULADO.md](docs/PLANO-PILOTO-SIMULADO.md).

- **AS IS × TO BE em fluxograma.** O AS IS virou passos estruturados (quem, sistema, minutos, origem) e cada bloco do processo diz quais passos substitui. O desenho mostra o que continua humano, o que é novo controle e o tempo liberado: aba **Antes e depois** do processo, cartão **Medir** dos roteiros e tela de decisão.
- **Linha de base declarada × medida.** Havendo medida, ela vale para o ROI e a tela mostra a correção. A amostra do protótipo vem do piloto (origem *simulado*); não há tela de cronometragem.
- **Recibo de decisão.** Aba **Por quê** da execução (e link na Auditoria): entradas mascaradas, versão e hash do desenho, modelo e motivos, ferramentas e permissões, condições, aprovação. O hash entra na trilha; o recibo baixa em JSON ou é impresso.
- **Qualidade dos retornos.** 👍/👎 de quem executou, amostra semanal de até 20 para o dono, nota por versão na Saúde (a revisão do dono pesa 2×, premissa) e a regra nova **qualidade baixa** (30% de 👎 ou mais, com pelo menos 5 avaliações; crítico a partir de 60%). Testes de sandbox e o histórico de demonstração não são avaliados.
- **Uso e adoção.** Aba **Uso** em Finanças: ativos por semana ÷ elegíveis (cadastro fictício), meta 25% e equilíbrio 15%, execuções, custo e cota, criadores, mais usados e tempo até o primeiro agente publicado.
- **Escada de integração.** Degrau 1 API, 2 n8n, 3 arquivo/planilha, 4 pedido humano, 5 RPA (só documentado), com risco, quem aprova e efeito na Saúde (premissas). **Pedir integração** para o que falta no catálogo.
- **Primeiros passos.** Cartão de 5 passos no Início, com progresso lido da trilha. Os guias: [do criador](docs/GUIA-CRIADOR.md), [treinamento](docs/TREINAMENTO.md) e [integração](docs/INTEGRACAO.md).
- **Piloto simulado e tela de decisão.** A Helena liga 3 meses de Atendimento e Prevenção a Fraudes, determinísticos e com quatro atritos (medida menor que a declarada, triagem reprovada e corrigida, planilha pelo degrau 3, só o Atendimento acima da meta de adoção). A aba **Decisão do piloto** mostra as metas de saída e recomenda por regra. **Reiniciar a demo** desfaz.

**Metas de saída** (premissas), por área:

| Meta | Alvo | Equilíbrio |
|---|---|---|
| Adoção semanal | 25% | 15% |
| Tarefa média à mão, medida | 7 min | 6,9 min |
| Escalada para humano (qualidade) | até 8% | sem meio-termo |
| Dado pessoal fora dos marcadores | zero | sem meio-termo |

Tudo na meta: escalar. Alguma entre o equilíbrio e a meta: estender 1 mês. Alguma abaixo: não escalar e corrigir.

### Matriz de acesso da 8.4 (o que mudou)

| Recurso | Quem | Regra |
|---|---|---|
| Aba **Decisão do piloto** e **Simular o piloto** | Helena (CoE de IA) | os demais não veem a aba (403 na API) |
| Aba **Uso** em Finanças | todos com Finanças | CoE: empresa; quem cria: a própria área; demais: o próprio uso |
| Avaliar um retorno | quem executou; o dono, na amostra da semana | uma avaliação por pessoa por execução |

## Novidades da 8.3.1

- **O sino volta a ter alertas depois de um roteiro.** O selo do seed agora guarda **como** o banco foi semeado. Os roteiros guiados começam sem alertas de propósito; antes, ao ligar de novo com `iniciar.bat`, a plataforma via o selo atual e mantinha o banco sem alertas. Agora um banco reiniciado por um roteiro é refeito como demonstração completa ao ligar (com uma linha de log dizendo o motivo). Custo aceito: ligar de novo **no meio de um roteiro** perde o estado dele; é só refazê-lo em Roteiros.
- **`iniciar.bat` / `iniciar.sh` dizem o que fizeram com a demonstração** (criada, mantida ou refeita) numa linha “Demo: …”. Para refazer a demonstração do zero, ligue com `STONEFALCON_DEMO_NOVA=1` (Windows: `set STONEFALCON_DEMO_NOVA=1` antes do `iniciar.bat`; Mac/Linux: `STONEFALCON_DEMO_NOVA=1 sh iniciar.sh`). **Atenção:** isso apaga o banco e a trilha de auditoria.
- **Pelo menos 2 alertas não lidos por pessoa.** Marina, Rafael e Carla ganham mais um alerta de sistema lento (cadastro do lojista e política), ligado ao processo de cada um. Nenhum alerta é inserido direto: as regras reais o abrem.
- **Texto que não estoura o cartão.** O JSON da ação pendente (“O agente quer: …”) quebra a linha dentro do próprio quadro; o título de cada passo da execução e os selos das Ferramentas não são mais espremidos. Regra nova em `docs/DESIGN.md`.

## Novidades da 8.3

- **Menu lateral em grupos.** Início mais quatro grupos sanfonados (Construir, Acompanhar, Gestão e valor, Apresentação); abrir um fecha os outros, e o grupo da página atual abre sozinho. Grupo sem aba permitida some e grupo com uma aba só vira link. Todas as abas da Helena cabem em 1366 × 768, e o menu rola por dentro em janelas mais baixas. O acesso continua vindo só do back.
- **Alertas de verdade em todos os perfis.** O seed ganhou um **selo de versão**: um banco semeado por uma versão antiga volta ao estado inicial atual ao subir (com uma linha de log); um banco atual não é tocado. Cada persona entra com um alerta não lido, um lido, um em tratamento (com nota) e um resolvido, todos abertos e fechados pelas regras reais. O Início mostra o card **“Seus alertas”**.
- **Processo compartilhado entre áreas.** O selo “Compartilhado” aparece nos dois lados, as execuções ficam visíveis e abríveis para as duas áreas, o Mapa de IA liga as duas áreas pelo processo e o alerta do processo chega ao dono **e** aos criadores das áreas com quem ele é compartilhado. O dono compartilha (e para de compartilhar) pelo botão **Compartilhar** do processo.
- **O falcão companheiro.** Fica no **poleiro**, ao lado da marca; fala por um **balão**; cumprimenta pelo nome ao entrar pela roda; **guia os roteiros** (voa até o controle de cada passo e diz a ação); e tem rotinas próprias com um teto de frequência (alerta novo, dica da página, espreguiçar, primeira execução do dia, dica nos estados vazios). O interruptor **“Silenciar o falcão”** fica no menu da pessoa. Regras em [`docs/DESIGN.md`](docs/DESIGN.md) §8.

## Novidades da 8.2

- **O falcão da plataforma.** O **rosto** do falcão (arco verde, bico em gancho, penas rosa) vira a marca: menu, entrada, favicon e extensão. O **corpo**, animado, aparecia só quando a plataforma responde a uma ação (na 8.3 ele ganhou poleiro, balão e rotinas próprias, veja acima): paira ao lado do status enquanto executa ou monta, voa até o sino ou até a aba certa (Execuções, Agentes, Processos, Revisões) ao concluir, faz um voo de boas-vindas até a marca ao entrar pela roda e fica parado nos estados vazios. Nunca aparece em erro ou bloqueio. Com “reduzir movimento” ligado, só surge parado no destino. Regras em [`docs/DESIGN.md`](docs/DESIGN.md) §8.
- **Ícones de linha** nas 15 abas do menu (agrupado na 8.3), nos botões de ação principal, nos selos de resultado e no menu da pessoa, sempre ao lado do texto.
- **Desenho por código.** `node scripts/gera_falcao.mjs` gera os desenhos (quadros do corpo, favicon, ícones da extensão); os arquivos gerados ficam no Git. Vindo da 8.1: recarregue a extensão em `chrome://extensions` para ver o ícone novo.

## Novidades da 8.1

- **Lucas e Helena também têm o seu processo.** Lucas (Engenharia): **Triagem de incidente de sistema** (registro de incidentes + estado atual dos sistemas → *Analista de incidentes* → condição “é crítico?” → chamado na fila da Engenharia). Helena (CoE de IA): **Revisão mensal do custo de IA** (resumo de Finanças → *Analista de custo de IA* → condição “passou do orçamento?” → aviso no Slack). Os dois ganharam o papel de **criador** (eles publicam pelo ciclo real e são donos). A ferramenta nova *Consultar o estado dos sistemas* mostra ok, lento ou fora de cada sistema da Stone.
- **Galeria do Estúdio v8.** Os padrões agora são **trabalhador + processo**: escolher um abre o agente de um passo e o processo pronto para montar (“Montar o processo”), sem o aviso “legado”. Há um padrão por persona e tudo vem de um **catálogo único da demo** (`backend/app/seed/catalogo.py`). O endpoint `agentes-exemplo` saiu.
- **Alertas entendem processos.** As regras avaliam processos publicados ou pausados: muitas execuções escaladas, lentidão, **orçamento a 80% (atenção) e 100% (crítico, as execuções são bloqueadas)** e sistema integrado com problema usado por um bloco. O alerta vai ao dono do processo (e à Engenharia, no caso de sistema), uma vez por processo, com o link **Abrir o processo**; Saúde conta o alerta na nota e lista os processos.
- **Cada persona entra com um alerta.** Processo de dúvidas lento (Marina), triagem falhando (Rafael), orçamento a 88% (Carla), estoque lento (Thiago), sistema de transações fora, só para a Engenharia (Lucas), e custo a 88% (Helena). Cada cenário toca só o que é da persona, e o passo “veja e trate o seu alerta” de cada roteiro guiado molda o mesmo cenário. Nenhum alerta é inserido direto: o estado é moldado e as regras reais o abrem. “Reiniciar a demo” restaura; os roteiros guiados começam sem alertas.
- **Assumir e tratar.** Quem recebe o alerta o **assume** com uma nota (“em tratamento · por X” para todos os destinatários), pode **devolver**, e cada regra oferece uma **ação** que respeita o perfil: pausar o processo, abrir o processo (lento), revisar o orçamento, abrir o sistema em Saúde ou restaurar o provedor. A ação assume o alerta sozinha (se outra pessoa já estava tratando, só a Helena age, e assume no lugar dela); tudo vai para a trilha, e o alerta fecha sozinho quando o problema some (guardando quem tratava).
- **Roteiros:** os seis ganham o passo “veja e trate o seu alerta”.

### Matriz de acesso da 8.1 (o que mudou)

| Recurso | Quem | Regra |
|---|---|---|
| Papel **criador** | + Lucas e Helena | cada um cria e mantém o processo da própria área; a aba Estúdio aparece para eles |
| Alerta: ver | destinatários (dono; Engenharia no sistema) e a Helena (todos) | os demais não veem (404 na API) |
| Alerta: **assumir** | quem vê o alerta | uma pessoa por vez (outro destinatário recebe 409); alerta resolvido não se assume |
| Alerta: **devolver** | quem assumiu ou a Helena | fica na trilha |
| Alerta: **ação** | pausar: quem opera o processo; orçamento: o dono ou a Helena; provedor: a Helena; abrir o sistema em Saúde ou o processo lento: quem recebe o alerta; alerta assumido por outra pessoa: só a Helena | quem não pode não vê o botão; a API devolve 403 (ou 409, se outra pessoa está tratando) |

## Novidades da v8

- **Seletor radial de persona** na tela de entrada: seis pessoas em roda, com mouse, teclado (setas, Enter) e `prefers-reduced-motion`; em tela estreita vira grade de cartões.
- **Agente é um trabalhador, processo é o fluxo.** O **agente** faz UMA tarefa de IA (ler e raciocinar), é reutilizável e tem versões e revisão. O **processo** (aba nova **Processos**) é o fluxo de blocos de baixo código: *dados*, *agente*, *plugin/ação*, *aprovação*, *condição* e *saída*, montados num canvas, com dono, versões imutáveis, revisão da Segurança no risco alto, ação sensível com confirmação humana e custo estimado. Um agente novo com mais de um passo é recusado, com uma mensagem apontando para os Processos; agentes de vários passos de bancos antigos ainda rodam, são só leitura e têm **“Converter em processo”**.
- **Tarefas de rotina, extensão, Mapa de IA e Finanças entendem processos**: agende um processo (“toda segunda às 9h”); a extensão lista processos e agentes agrupados; o Mapa ganhou a camada **processos** (criador → processo → agentes → modelos → plugins → plataformas) com pulsos; Finanças mostra custo, ganho e ROI **por processo**, com os agentes por dentro e o orçamento do processo.
- **Plugin Arquivos e Planilhas, de verdade** (selo **real**; os demais seguem simulados): envie CSV ou Excel (até 2 MB, 5.000 linhas e 30 colunas), escolha a classificação (no máximo o seu nível) e as áreas; agentes e processos listam, leem (com filtro), acham, acrescentam e atualizam linhas. CPF, CNPJ, cartão, e-mail e telefone viram marcadores antes de qualquer modelo; escrita em arquivo confidencial ou restrito espera a confirmação de uma pessoa; cada escrita registra quem, qual agente ou processo e qual linha. A página mostra a prévia, a versão atual para baixar e os números de uso. Usa `openpyxl`.
- **Crie o seu plugin** (aba Plugins, só criadores e Engenharia): cole a descrição **pública** de uma ferramenta de mercado e a plataforma rascunha um plugin **interno** (nome e ícone genéricos, ferramentas, riscos e a conta de comprar × construir). A **analista de IA** (Helena, papel `ai_analyst`) aprova com parecer; dado confidencial ou restrito ainda passa pela **Segurança**; ninguém decide o próprio pedido. Aprovado, o plugin entra no marketplace como **interno · conceitual** (simulado), pode ser integrado e usado como bloco de processo.
- **Roteiros e pitch v8:** as quatro personas que criam fazem *agente → processo*; o pitch (Helena, 10 min) vai do seletor ao plugin criado pela equipe. Três Perguntas da Ferramenta novas: separar agentes e processos, o plugin é de verdade, como evitar clonar uma ferramenta de fornecedor.

### Matriz de acesso da v8 (o que mudou)

| Recurso | Quem | Regra |
|---|---|---|
| Aba **Processos** | todos veem; criadores da área criam e editam | executar exige a área e o nível; revisão da Segurança no risco alto |
| Agente novo | criadores | só um passo; mais de um é recusado (422) |
| Arquivos e Planilhas: enviar | qualquer perfil com a aba Plugins | classificação ≤ nível de quem envia; a área de quem envia sempre entra |
| Arquivos e Planilhas: ler e escrever | quem tem a **área E o nível** do arquivo | de outra área ou nível menor: negado e auditado; escrita confidencial+ espera confirmação |
| **Crie o seu plugin** | criadores e Engenharia (os demais recebem 403) | só informação pública; sem marca, logotipo nem código |
| Decidir o pedido | **Helena** (analista de IA); **Lucas** (Segurança) no dado confidencial ou restrito | parecer obrigatório; nunca o próprio pedido (quando o pedido é do Lucas, a Helena decide a etapa dele) |

### Arquivos e Planilhas: um uso por persona

| Persona | Arquivo (dados fictícios) | Processo | Como chegar (≤ 3 cliques) |
|---|---|---|---|
| Marina | `faq-atendimento.csv` (interno) | Consulta ao FAQ de atendimento | Processos → o processo → Executar |
| Rafael | `chargebacks-triagem.csv` (restrito, risco) | Registro da decisão de triagem (grava só depois da confirmação) | Processos → o processo → Executar |
| Carla | `beneficios-rh.csv` (confidencial, CPF e e-mail mascarados) | Consulta de benefícios do colaborador | Processos → o processo → Executar |
| Thiago | `pedidos-troca.csv` (interno) | Pedidos de troca pendentes (marca o pedido tratado) | Processos → o processo → Executar |
| Lucas | `registro-incidentes.csv` (interno) | Registro de incidente de sistema (compartilhado com a Engenharia) | Plugins → Arquivos e Planilhas → prévia |
| Helena | `financas-resumo-inicial.csv` | **Exportar para planilha** em Finanças cria um arquivo novo que ela vê e baixa | Finanças → Exportar para planilha |

**Reiniciar a demo** restaura os seis arquivos e remove os plugins criados pelos pedidos.

## Novidades da v7

- **Atalho “Criar Agente de IA” na extensão** (painel lateral e menu do botão direito): abre o Estúdio numa aba nova, já no mesmo perfil, por um **passe de uso único** (60 s, vale uma vez; nem o perfil nem o texto vão no endereço). Quem não tem a aba Estúdio (Helena, Lucas) vê “Seu perfil não cria agentes”. Com uma planilha aberta, o painel oferece **“Criar Agente de IA a partir desta planilha”**.
- **Vários provedores de IA + balanceador.** Registro único (`backend/app/llm/registro.py`) com Claude, Gemini, GPT, DeepSeek e Grok, preços das tabelas públicas de 17/11/2026 (fonte e data em cada modelo). **Só o Claude roda de verdade; os outros são simulados** (selo “simulado” em toda tela). O balanceador dá a cada passo um nível de esforço (leve a crítico), escolhe o modelo mais barato que atende, delega a outro provedor se um cai e mostra “como o agente decidiu” na execução. Em Saúde, a Helena vê a política, simula a queda de um provedor e roda uma carga de teste. Finanças mostra o gasto por provedor e por modelo e o “e se tudo rodasse em X”.
- **Mapa de IA** (aba só da Helena): quem criou → agentes → modelos por provedor → plugins/ferramentas → plataformas, atualizado sozinho a cada poucos segundos, com pulso por execução, filtros por área e provedor e linha do tempo.
- **Tarefa de rotina:** o criador agenda um agente publicado (“toda segunda às 9h”) com entrada fixa; roda em nome de quem agendou, com as mesmas permissões, guardrails e orçamento; ação sensível espera a confirmação humana. Na demo, o relógio acelerado e “Rodar agora” mostram isso sem esperar.
- **Plugin Google Sheets** (só leitura) e a **planilha fictícia local** (`/demo/planilha`, para ensaiar sem internet). O Google Sheets desenha a grade sem texto selecionável, então a extensão lê só o **endereço** da aba e a plataforma importa a versão **publicada na web**.
- **Roteiro do pitch v7** (aba Roteiros, da Helena) e três Perguntas da Ferramenta novas. Detalhes em [ENSAIO-GERAL.md](docs/ENSAIO-GERAL.md).

## Acesso por perfil e plugins (v6)

**A interface obedece ao perfil.** O back diz, junto com os dados da pessoa logada (`/eu`), quais abas ela vê (`abas`, calculado a partir dos papéis em `app/core/identidade.py`: uma fonte de verdade só). O menu e as rotas do front só leem essa lista; endereço digitado sem permissão volta ao Início; a API responde 403.

| Aba | Helena Castro (CoE de IA) | Demais perfis |
|---|---|---|
| Início, Agentes, Execuções, Saúde, Finanças, Ferramentas, **Plugins** | sim | sim |
| **Mapa de IA** (v7) | sim | **não** |
| Estúdio / Revisões / Auditoria | pelos papéis (criador / revisor de segurança / CoE ou Segurança), como na v5 | idem |
| **Roteiros** (todos), **Painel executivo**, **Perguntas da Ferramenta** (Alt + B) | sim | **não** |

Cada pessoa vê só o próprio roteiro (card “Seu roteiro guiado”, no Início). Os passos de quatro olhos continuam trocando de perfil (Rafael → Lucas → Helena; Carla → Lucas; Lucas → Marina): quem participa de um passo consegue carregar o roteiro para a barra funcionar, mas a página AS IS × TO BE de outra persona volta ao Início. “Perguntas da banca” virou **Perguntas da Ferramenta** e é só da Helena; os roteiros dos outros perfis terminam no cartão AS IS × TO BE.

**Fotos das personas** em `backend/app/static/avatares/<id>.png` (servidas em `/avatares/`); se a foto não carrega, aparecem as iniciais na cor da persona.

**Marketplace de plugins (simulado).** A aba **Plugins** mostra 10 plugins homologados (Arquivos e Planilhas, Zendesk, Salesforce, Slack, Jira, Google Drive, Google Sheets, ServiceNow, SAP SuccessFactors, Datadog), mais os criados pelos pedidos “Crie o seu plugin”: nomes reais, ícone genérico por categoria e selo “simulado”, sem logo oficial. Os plugins simulados nunca são executados: só as ferramentas que eles trazem, com o mesmo contrato do Catálogo. Na v8 há um décimo plugin, **Arquivos e Planilhas**, que funciona de verdade (selo “real”).

- **Integrar** (criador da área do plugin ou Engenharia): plugin público/interno entra na hora; as ferramentas aparecem no Catálogo com a origem “plugin X” e viram passo no Estúdio. Plugin **confidencial ou restrito** (Salesforce, SAP) vira pedido na fila de Revisões do Lucas, com parecer; ninguém aprova o próprio pedido (o pedido feito pela Segurança é decidido pela Helena, na página do plugin); quem pediu recebe o resultado nos alertas. Escrita em dado confidencial (registrar interação no Salesforce) exige confirmação humana a cada execução. Quem não cria nem governa só registra o pedido.
- **Página do plugin integrado:** agentes que usam, chamadas no mês, custo, latência e saúde (das execuções reais da demo) e, para Zendesk, Slack e Jira, uma janela simulada do sistema externo. Sem nível para a classificação do plugin, só os números agregados.
- Remover a integração tira as ferramentas do Catálogo; os agentes que as usam ficam sinalizados e escalam com o motivo. Integração, pedido, aprovação e remoção ficam na auditoria; reiniciar a demo desfaz tudo.
- O roteiro do Thiago inclui integrar o Slack e ver o aviso do agente no canal #logistica.
- Observação: aprovar um plugin não libera dado para todos. O SAP é confidencial e homologado só para Pessoas (RH): depois de aprovado, roda para a Carla, mas não para quem é de outra área ou não tem o nível.

## Roteiros guiados (v5)

A demonstração deixou de depender de quem apresenta saber onde clicar. Cada persona tem um **roteiro**: a mesma jornada, do mesmo jeito sempre, com entradas pré-determinadas e sem chave da API.

Na tela inicial (“Quem é você hoje?”) escolha **Iniciar roteiro**. A barra na base mostra “Passo 3 de 8 · Testar no sandbox”, a ação esperada e a fala sugerida; **Avançar** troca de perfil sozinho e abre a tela do passo. **Reiniciar** devolve a plataforma ao estado exato do início do roteiro.

| Persona | Processo (AS IS → TO BE) | O que o roteiro prova |
|---|---|---|
| **Marina Duarte** (Atendimento) | Resposta a dúvidas de lojistas: 8 min (hipótese) → agente | Criação sem código, publicação sem fila, uso na plataforma e na extensão |
| **Rafael Lima** (Prevenção a Fraudes) | Triagem de chargebacks: 25 min (hipótese) → agente | Passos paralelos, roteador explicando o Sonnet, **pausa para confirmação humana**, revisão de segurança e auditoria |
| **Carla Nogueira** (Pessoas) | Férias e benefícios: 10 min (hipótese) → agente | CPF e e-mail da ficha viram marcadores antes do modelo; nada no log |
| **Thiago Moreira** (Logística) | Troca de maquininha: 12 min (hipótese) → agente | Cadastro, regra e estoque em paralelo; nova ferramenta de estoque; chamado e aviso |
| **Lucas Prado** (Engenharia) | Governança sem headcount | Revisão só do risco alto, sistema fora do ar → alerta → pausa de emergência → normalização |
| **Helena Castro** (CoE de IA) | Gestão do retorno e do custo | AS IS × TO BE consolidado, 5 critérios da banca, economia do roteador, calculadora partindo dos processos |

Cada roteiro inclui uma avaliação 👍/👎 e termina num cartão **AS IS × TO BE**: o fluxograma e os 5 critérios (tempo, custo, produtividade, erros, ROI). O da Helena e o pitch passam pelo piloto simulado e terminam na tela de decisão. **Cada número diz de onde vem**: *medido* (tempo do agente e custo em tokens da execução do roteiro), *estimado* (sem execução, pelo desenho do agente), *premissa* (R$ 45/h, aproveitamento, conferência humana) *hipótese* (o AS IS, até validarmos com a área) ou *simulado* (gerado pelo piloto, não é medição).

**Perguntas da Ferramenta** (só da Helena): tela própria (menu, ou **Alt + B** de qualquer lugar) com 3 a 5 perguntas por persona e por tema (segurança, custo, escala, por que não um low-code genérico), cada uma com a resposta curta e o botão **Mostrar na tela**.

**Roteiro do pitch de 8 a 10 minutos e checklist:** [ENSAIO-GERAL.md](docs/ENSAIO-GERAL.md). **Perfis (login simulado):** as seis personas acima; nos campos do agente ninguém digita código: lojista se escolhe pelo nome, colaborador vem como “Eu mesmo” (e o RH busca outros por nome).

## Arquitetura

```
 frontend (React + Vite + Tailwind + React Flow)        extensão (MV3)
                         │  /api/v1                         │
                         ▼                                  ▼
 backend FastAPI ── Estúdio ── Runtime (DAG + loop + roteador) ── Ciclo de vida ── Saúde ── Finanças
        │                │          (agente = trabalhador · processo = fluxo de blocos)
        │          Guardrails ──── Catálogo de ferramentas ── Plugins (simulados + Arquivos e Planilhas, real)
        │                              (mocks; em produção: webhooks n8n/APIs)
        ▼
 SQLite (protótipo) / Postgres (produção) · trilha de auditoria encadeada por hash
        ▲
 Claude Haiku 5.5 / Sonnet 5.5 (ou simulador); Gemini, GPT, DeepSeek e Grok só simulados
```

| Pasta | Conteúdo |
|---|---|
| `backend/app/studio` | onboarding guiado: descrição → blueprint (Sonnet ou galeria de padrões) |
| `backend/app/runtime` | executa o grafo, loop de raciocínio, limites, escalada, aprovação e retomada |
| `backend/app/llm` | cliente Claude (cache de prompt, reserva em recusa), simulador, roteador, preços |
| `backend/app/tools` | catálogo, permissões, executor governado, sistemas fictícios |
| `backend/app/guardrails` | mascaramento (portado do v3) e detecção de instrução embutida |
| `backend/app/agents` | blueprint, risco e custo estimado, ciclo de vida, versões e diff |
| `backend/app/observability` | métricas, alertas, nota de saúde |
| `backend/app/finance` | premissas, resumo, ROI, calculadora, indicadores da banca |
| `backend/app/processos` | processos de blocos: blueprint, compilação para o runtime, validação, ciclo de vida, conversão de fluxos antigos |
| `backend/app/plugins` | marketplace: definições dos plugins, **Arquivos e Planilhas (real)**, pedidos “Crie o seu plugin” e plugins internos, sistemas externos fictícios, integração e página consolidada |
| `backend/app/seed` | agentes de exemplo, demo inicial, histórico sintético |
| `backend/app/roteiros` | roteiros por persona, valor medido (AS IS × TO BE), Perguntas da Ferramenta, reinício por roteiro |
| `backend/app/runtime/respostas.py` | respostas pré-determinadas dos agentes (modo simulado e reserva do modo real) |
| `backend/app/static/helpdesk.html` | helpdesk fictício para ensaiar a extensão |
| `frontend/src/pages` | uma tela por arquivo |

## Números e de onde vêm

- **Preços** (US$/milhão de tokens, tabela oficial da Anthropic, conferida em 15/11/2026): Haiku 5.5 a 0,10 / 0,50 (prompts até 100 mil tokens; acima, 0,50 / 2,50); Sonnet 5.5 a 2 / 10, leitura de cache 0,10. A leitura de cache do Haiku (0,01) é **estimativa** (10% da entrada). Confira na véspera.
- **Dólar:** R$ 5,52 (`docs/custos-estimados.txt`). Ajuste em `COTACAO_DOLAR`.
- **Investimento e operação:** `docs/custos-estimados.txt` — R$ 690 mil (com 15% de contingência), módulos de integração R$ 300 mil, R$ 6,9 mil/mês de hospedagem + R$ 16 mil/mês de sustentação.
- **Premissas nossas, a validar num piloto:** R$ 45/h, 50% do tempo liberado vira ganho real, 2 min de conferência humana por tarefa, 25% de adoção em 12 meses, 1 execução por usuário ativo por dia útil, 8% de retrabalho manual.
- O **histórico de demonstração** é gerado pelo próprio app (marcado `demo`), não é medição. O **piloto simulado** também (selo *simulado*; semente fixa).
- **Calculadora, cenário base:** payback no mês 21, VPL de R$ 773.842 e TIR de 57,4% a.a. (conferidos na 8.4.0).

## Apresentação ao board

O deck tem 24 slides principais e 10 anexos (9 min 25 s, com a demo) e segue três partes: o problema, a solução com a prova e o pedido. A Big Idea abre e fecha: **“A Stone pode democratizar a IA sem descentralizar o controle”**. Ordem e história em [STORYBOARD.md](docs/STORYBOARD.md); falas em [ENSAIO-GERAL.md](docs/ENSAIO-GERAL.md); arquivos e como regerar em [entregaveis/LEIA-ME.md](entregaveis/LEIA-ME.md).

**O pedido (tranche 1, R$ 908.700 ≈ R$ 0,91 mi):** plataforma (R$ 690 mil) + 2 conectores (R$ 150 mil) + 3 meses de piloto (R$ 68,7 mil). Os 2 conectores restantes (tranche 2, R$ 150 mil) só vêm se as [metas de saída](docs/REQUIREMENTS.md#metas-de-saída-do-piloto) passarem. No cenário base: payback no mês 21, VPL de R$ 0,77 mi e TIR de 57% a.a.; a premissa é 25% de adoção e o equilíbrio é perto de 15%.

## O que foi testado e o que não foi

- **874 testes automáticos** (`uv run pytest -q`): semelhança de texto e guardrails portados do v3, catálogo e permissões, runtime (paralelismo real, aprovação, retomada com o dado real, limites, escalada), Estúdio, ciclo de vida e revisão, alertas, finanças e as rotas da API. O **ensaio geral** (`tests/test_roteiros.py`) percorre os seis roteiros do início ao fim pela API (e `tests/test_pitch.py`, o roteiro do pitch v8); `tests/test_matriz_v7.py` confere a matriz de acesso da v7 para os seis perfis; `tests/test_acesso.py` confere a matriz de acesso (abas × perfis, roteiros × perfis, cada passo dos roteiros com o perfil do passo) e `tests/test_plugins.py` o marketplace.
- **Testado no navegador:** as telas da v4 e, na v5, os roteiros da Marina (até o helpdesk com o painel do copiloto), do Rafael (criação, revisão do Lucas, execução com confirmação e cartão AS IS × TO BE) e do Lucas (até o catálogo), o consolidado da Helena e as perguntas; na v6, o menu por perfil (Marina e Helena), a redireção de endereço sem permissão, a vitrine de plugins, a integração do Zendesk (Marina) e a do Slack no roteiro do Thiago até a criação do agente, além das capturas de tela refeitas.
- **Não testado:** chamadas à API real da Anthropic (não havia chave neste ambiente; o formato segue o SDK oficial `anthropic` 2.8), a **extensão carregada no Chrome** (os arquivos foram checados e o painel foi testado dentro do helpdesk fictício, mas o botão flutuante, o menu do botão direito e o painel lateral nativo não foram exercitados), os roteiros de Carla, Thiago e o restante do Lucas e da Helena na interface (cobertos só pelo ensaio via API), `iniciar.bat` numa máquina limpa e o Edge. Os tempos AS IS dos roteiros são hipóteses. **Na 8.4.0**, os seis roteiros e o pitch passaram de ponta a ponta no navegador, sem chave e sem internet (os passos da extensão, que abrem fora do app, não foram conferidos).

## Protótipo x produção

| No protótipo | Em produção |
|---|---|
| login simulado por personas | SSO da Stone (grupos → papéis e nível de acesso) |
| sistemas internos fictícios | conectores reais (APIs internas ou webhooks n8n), mesmo contrato |
| semelhança por radicais e sinônimos | embeddings |
| guardrails por expressões regulares | serviço de prevenção a vazamento (DLP) + classificador de injeção |
| SQLite, **um processo** (a sequência da auditoria é protegida por trava em memória) | Postgres com controle de acesso e retenção; sequência da trilha por trava no banco (`SELECT ... FOR UPDATE` ou sequência), para rodar com vários processos |
| trilha encadeada por hash | o mesmo, com os hashes diários publicados num cofre externo (WORM) |
| alertas no sino da plataforma | também por e-mail/Slack e plantão |
| mapa de marcadores pendentes em memória | cofre de segredos com expiração |

## Uso de IA

O código deste protótipo foi escrito com o Claude (Anthropic), a pedido da equipe. Registrem isso na declaração de uso de IA do trabalho.
