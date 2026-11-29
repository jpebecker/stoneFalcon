# Guia de integração: sistemas fora do catálogo

Leitura de uns 5 minutos. Para sistemas pequenos, privados ou sem API, que não têm plugin homologado.

> Protótipo acadêmico (UFSC) para o desafio StoneLab. Não é um produto da Stone. Pessoas, áreas e dados são fictícios. No protótipo, os sistemas externos são simulados.

## A escada

Quanto mais baixo o número, mais controlado o caminho. Risco, quem aprova e efeito na Saúde são **premissas** do protótipo.

| Degrau | Como liga | Risco | Quem aprova | O que a Saúde enxerga |
|---|---|---|---|---|
| 1 | API oficial | baixo | Criador da área ou Engenharia; dado sensível passa pela Segurança | Erro e latência de cada conector |
| 2 | n8n | médio | Engenharia de Plataforma | A falha do fluxo; o que acontece dentro dele não aparece |
| 3 | Arquivo ou planilha | médio | Dono do dado na área | Só a falha de leitura; dado velho não gera alerta |
| 4 | Pedido humano: alguém executa e devolve | alto | Analista de IA e dono do processo | Fila e demora não são medidas |
| 5 | RPA (robô na tela) | alto | Não disponível no protótipo | Quebra quando a tela muda |

## Como escolher o degrau

1. O sistema tem API oficial e documentada? **Degrau 1.**
2. Não tem, mas já há um fluxo n8n ou um webhook? **Degrau 2.**
3. Ele exporta planilha ou CSV que alguém mantém em dia? **Degrau 3.**
4. Só uma pessoa consegue consultar ou executar? **Degrau 4.**
5. Só funcionaria um robô clicando na tela? **Pare.** Está fora do protótipo.

Na dúvida entre dois, escolha o de número menor que você consiga manter. Revise quando o sistema ganhar API.

## Usar uma planilha agora (degrau 3)

1. Abra **Plugins** e entre em **Arquivos e Planilhas**.
2. Envie o CSV ou Excel: até 2 MB, 5.000 linhas e 30 colunas.
3. Escolha a classificação (no máximo o seu nível) e as áreas.
4. Dado confidencial ou restrito: confirme que você, dono do arquivo, aceita o risco.
5. Use as ferramentas de ler, achar, acrescentar e atualizar linhas nos seus processos.

Escrita em arquivo confidencial ou restrito espera a confirmação de uma pessoa.

## Pedir uma integração ao CoE

Podem pedir: quem cria e a Engenharia.

1. No **Estúdio** ou em **Plugins**, clique em **Pedir integração**.
2. Preencha a ferramenta, o texto **público** das funcionalidades, a finalidade, as áreas e a sensibilidade dos dados.
3. Gere o rascunho e revise o nome, as ferramentas e o que cada uma lê ou escreve.
4. Confira o **degrau sugerido** e troque se não fizer sentido.
5. Dado confidencial ou restrito nos degraus 3 ou 4: marque que aceita o risco.
6. Envie e acompanhe o estado na aba **Plugins**.

**O caminho da aprovação no protótipo:**

1. A analista de IA (Helena) decide, com parecer.
2. Dado confidencial ou restrito passa também pela Segurança (Lucas).
3. Ninguém decide o próprio pedido.
4. Aprovado, o plugin entra no marketplace como **interno · conceitual** (simulado) e pode ser integrado.

## O que levar no pedido

- Para que serve e quem vai usar.
- O que será lido e o que será escrito.
- Que dados pessoais ou confidenciais passam por ali.
- Quem é o dono do sistema e quem mantém o dado em dia.
- Volume esperado e o que acontece se o sistema parar.

Não cole documento interno, código, logotipo nem nome de marca na especificação.

## Riscos por degrau e como reduzir

| Degrau | Risco principal | Como reduzir |
|---|---|---|
| 2 | Falha escondida dentro do fluxo | Nomear um responsável pelo fluxo |
| 3 | Decisão com dado desatualizado | Combinar a frequência de atualização e escrevê-la na descrição |
| 4 | Fila parada sem ninguém saber | Definir prazo e quem cobre a ausência |

**Regra que a plataforma aplica no degrau 4:** agente ou processo de risco alto só usa uma ferramenta desse degrau com uma **aprovação humana antes** dela no processo.

Veja também o [guia do criador](GUIA-CRIADOR.md) e a [trilha de treinamento](TREINAMENTO.md).
