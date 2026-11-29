# Guia do criador: do primeiro agente à publicação

Leitura de uns 6 minutos. Os cinco passos abaixo são os mesmos do cartão **Primeiros passos**, no Início. O cartão marca cada passo sozinho, pelo que você fez de fato.

> Protótipo acadêmico (UFSC) para o desafio StoneLab. Não é um produto da Stone. Pessoas, áreas e dados são fictícios.

## Antes de começar

- **Agente** faz uma tarefa de IA: ler, raciocinar e responder. **Processo** é o fluxo inteiro em blocos, com um ou mais agentes dentro.
- Você só usa as ferramentas que o seu papel permite.
- Dados pessoais (CPF, cartão, e-mail, telefone) viram marcadores antes de chegar ao modelo.
- Escolha uma tarefa repetitiva, com entrada clara e um resultado que você sabe conferir.

## 1. Escolher um modelo da galeria

1. Abra **Estúdio**.
2. Em **Ou comece por um exemplo**, clique no que mais parece com o seu trabalho.
3. Leia **Como o agente vai trabalhar**: instruções, ferramentas, risco e custo estimado.
4. Ajuste o nome, o objetivo e os campos de entrada.

Para começar do zero, descreva a tarefa com as suas palavras e clique em **Montar meu agente**. Para o cartão marcar este passo, use um exemplo da galeria.

Falta um sistema? Use **Pedir integração** e veja o [guia de integração](INTEGRACAO.md).

## 2. Testar no sandbox

1. Role até **Testar no sandbox**.
2. Preencha a entrada. Lojista se escolhe pelo nome.
3. Clique em **Executar teste**.
4. Confira o resultado e os passos. Se não serviu, mude as instruções e teste de novo.

O teste roda com as suas permissões, sobre sistemas fictícios. Nada é publicado.

## 3. Publicar

1. Confira o selo de risco.
2. Risco baixo ou médio: clique em **Publicar**.
3. Risco alto: o botão vira **Enviar para revisão**. A Segurança aprova ou devolve com parecer; quem escreveu nunca revisa.

A versão publicada não muda. Editar cria uma versão nova em rascunho, e a anterior segue no ar até você publicar a nova.

## 4. Ver o custo da execução

1. Abra **Agentes** (ou **Processos**) e entre no que você publicou.
2. Preencha a entrada e clique em **Executar**.
3. Veja o custo, o número de chamadas de modelo e o tempo no topo da execução.
4. A aba **Por quê** da execução mostra em que a resposta se baseou.

Ação sensível pausa a execução e espera a confirmação de uma pessoa. No modo simulado o custo é estimado, não cobrado.

## 5. Avaliar o retorno

1. No fim da execução, responda **Este retorno serviu?**
2. Se não serviu, escolha o motivo: errado, incompleto, tom, demorou ou outro.

As avaliações formam a nota de qualidade de cada versão, que aparece em **Saúde**.

## Depois de publicar

1. Toda semana, abra **Saúde** e revise a **Amostra da semana** (até 20 execuções).
2. Alerta no sino: assuma, trate e veja se fechou.
3. Nota baixa: corrija no Estúdio, publique a versão nova e compare as notas.
4. Em **Finanças**, acompanhe custo, orçamento e quem está usando.

Próximo passo: a [trilha de treinamento](TREINAMENTO.md).
