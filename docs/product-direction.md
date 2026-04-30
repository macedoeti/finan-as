# Direção de Produto do nucon

## Visão

O `nucon` deve evoluir de um sistema de controle de receitas e despesas para uma plataforma de gestão da vida financeira pessoal e familiar.

O objetivo não é apenas ajudar o cliente a registrar gastos do mês, mas permitir que ele tenha uma visão simples, rápida e confiável de tudo o que impacta sua vida financeira:

- receitas e despesas
- recorrências
- contas e cartões
- patrimônio
- dependentes e estrutura familiar
- metas
- orçamento
- compromissos financeiros
- proteção patrimonial
- resultado mensal e DRE pessoal

## Princípios de produto

Com base no posicionamento e na proposta observada no site [Minhas Economias](https://minhaseconomias.com.br/), o `nucon` deve seguir estes princípios, sem copiar conteúdo, estrutura visual ou elementos proprietários:

- centralizar a vida financeira em um único lugar
- falar com o usuário em linguagem simples e acolhedora
- mostrar valor já na primeira navegação
- manter o produto leve, útil e rápido
- conectar organização financeira com sonhos, segurança e tranquilidade
- permitir visão individual e familiar da vida financeira
- transformar dados em clareza, e não em complexidade

## Aprendizados de interface

Os pontos de interface mais interessantes observados na referência e que fazem sentido para o `nucon` são:

- comunicação comercial clara e humana
- promessa de valor fácil de entender
- foco em visão consolidada da vida financeira
- presença de recursos ligados a objetivos, orçamento, categorização e família
- sensação de produto acessível para pessoas comuns, e não para especialistas financeiros

No `nucon`, esses aprendizados devem se traduzir em:

- páginas com leitura executiva
- linguagem sem tecnicismo desnecessário
- filtros úteis e objetivos
- cards e blocos que expliquem contexto, não apenas números
- jornada mobile com pouco atrito

## Escopo-alvo do produto

### Núcleo financeiro

- receitas
- despesas
- extrato consolidado
- contas
- cartões
- categorias
- recorrências
- fluxo de caixa
- orçamento mensal
- objetivos financeiros

### Núcleo patrimonial

- bens móveis
- bens imóveis
- investimentos
- dívidas e obrigações
- seguros
- reservas
- evolução patrimonial

### Núcleo familiar

- dependentes
- filhos
- membros da família
- responsabilidade financeira por membro
- despesas por pessoa ou núcleo familiar

### Núcleo gerencial

- dashboard financeiro
- resultados por período
- comparativos
- alertas
- DRE pessoal
- visão por competência e por caixa

## Arquitetura funcional recomendada

### Módulos principais

- Dashboard
- Receitas
- Despesas
- Lançamentos recorrentes
- Contas
- Cartões
- Categorias
- Patrimônio
- Família
- Objetivos
- Relatórios
- DRE Pessoal
- Configurações

### Navegação-alvo

- Dashboard
- Receitas
- Despesas
- Recorrências
- Contas
- Patrimônio
- Família
- Categorias
- Relatórios
- DRE Pessoal
- Configurações

## Modelos que precisam entrar na próxima fase

### Recorrências financeiras

Cada lançamento deve poder ser:

- único
- recorrente por período definido
- recorrente por tempo indeterminado

Campos esperados:

- tipo de recorrência
- frequência
- data inicial
- data final opcional
- quantidade de ocorrências opcional
- recorrência indefinida
- dia preferencial de cobrança ou recebimento
- próxima geração
- ativo ou pausado

### Patrimônio

O sistema deve aceitar cadastro de:

- imóvel
- veículo
- saldo de investimento
- participação societária
- bem de alto valor
- dívida vinculada a patrimônio

Campos esperados:

- tipo do bem
- descrição
- valor atual
- data de aquisição
- titular
- observações
- documentos futuros

### Família e dependentes

O sistema deve aceitar cadastro de:

- filhos
- cônjuge
- dependentes
- outros membros relevantes para a vida financeira

Campos esperados:

- nome
- vínculo
- data de nascimento opcional
- observações
- participação em despesas

## Ordem recomendada de implementação

### Fase 1

- recorrências financeiras
- melhoria do modelo de lançamentos
- visão de extrato consolidado

### Fase 2

- patrimônio
- família e dependentes
- vínculos entre despesas e pessoas

### Fase 3

- objetivos
- orçamento
- comparativos
- DRE pessoal

## Decisão de produto

O `nucon` não deve ser tratado como um sistema administrativo genérico com controle financeiro básico.

Ele deve ser tratado como uma plataforma de organização da vida financeira do cliente, com experiência simples, linguagem próxima e profundidade suficiente para crescer até uma visão patrimonial e gerencial completa.
