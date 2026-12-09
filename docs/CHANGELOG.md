# Changelog

## Perfil

- Informações pessoais usa um diálogo exclusivo para a troca de foto, aberto pelo lápis sobre o avatar.

- Moradores podem enviar uma foto pelo perfil. O servidor limita a troca a uma vez a cada sete dias.

- O cabeçalho usa o nome e a foto do mesmo cadastro de morador que aparece em Informações pessoais.

## Hospedagem

- A dependência JOSE usada pelo Firebase Admin tem suporte ao carregamento CommonJS da Vercel.

- A função de produção resolve os imports internos pelos nomes dos arquivos JavaScript compilados.

- A configuração da Vercel inclui rotas diretas da SPA e a API de moradores com credencial Firebase de servidor.

## Compras

- Os ajustes do carrinho abrem e fecham com uma transição e recolhem ao tocar fora.

- A linha do carrinho alterna entre quantidade × produto com preço editável e ajustes com subtotal e remoção.

- O carrinho mostra produtos em linhas compactas e expande os controles de quantidade quando necessário.

- Ao adicionar pelo catálogo, a tela rola até o item. No Mercado, o foco vai para o preço.

- Lista, Mercado e Despensa têm filtros horizontais por categoria e agrupamento compacto de produtos.

- O preço do carrinho é digitado em centavos e formatado enquanto a pessoa digita.

- Lista por categoria, catálogo em português e reposição pela despensa.
- Compra ativa compartilhada em tempo real, calculadora de quantidade e preço, confirmação e histórico.

## Finanças

- A Visão geral destaca o total mensal da casa. Meu controle exibe o status de cada cobrança e consulta atualizações de pagamento enquanto a tela está aberta.

- A linha inteira da cota funciona como checkbox de pagamento para gestores e fica verde quando paga.

- Meu controle mostra o total do mês selecionado. Gestores podem marcar e desmarcar o pagamento de cada cota nos detalhes da conta.

- Cotas editáveis permitem fixar valores e redistribuir automaticamente o saldo entre os demais participantes.

- Meu controle destaca os totais por frequência acima da lista compacta de contas.

- A Visão geral usa uma lista compacta. A divisão e a edição ficam nos detalhes de cada conta.

- O campo de vencimento opcional acompanha a frequência da conta.

- Todas as cotas de uma conta usam o mesmo valor, arredondado para cima ao centavo.

- Cotas por núcleo aparecem para todos os integrantes do grupo. A prévia mantém o resumo quando há ajuste de centavos e as contas aceitam vencimento opcional com dia e mês.

- Contas da casa podem ser cadastradas e editadas com valor, frequência e divisão por moradores ou núcleos. Meu controle reúne as cotas atribuídas à pessoa conectada.

## Moradores

- Gestores podem conceder ou remover o perfil de outro morador em Editar morador. O cadastro de contas e tarefas exige esse perfil.

## Tarefas

- O Início usa cartões compactos com os títulos Minhas tarefas e Tarefas da casa.

- Agenda, Serviços, Rotinas e resumos do Início usam o mesmo estado vazio centralizado de Finanças.

- O Início mostra apenas as pendências da primeira data com tarefas a partir de hoje.

- A agenda prioriza atrasadas e os próximos sete dias. O histórico fica recolhido. Moradores com convite pendente podem receber tarefas em ambientes elegíveis.

- A lista virou uma agenda por dia. Cada tarefa abre detalhes e ações em um diálogo.

- O cadastro valida cada etapa antes de avançar, confirma descarte em um diálogo do app e gera as ocorrências programadas dos próximos sete dias ao consultar Tarefas.

- Atalhos Serviços e Rotinas mais baixos, escolha de tipo segmentada e indicador de etapa junto ao título. Diálogos sobrepostos ganham separação visual.

- Rotinas concentra a criação única e recorrente em quatro etapas. Tarefas filtra por Minhas, Todas ou morador.

- O mesmo serviço pode ser usado em vários ambientes. O ambiente é escolhido na rotina ou na tarefa avulsa.

- A lista de Tarefas exibe os filtros e as ocorrências. Os controles de escala e disponibilidade saíram dessa tela.

- A lista de Tarefas passa para /tasks, com Minhas e Todas. O cartão Tarefas abre a criação avulsa. O formulário único de rotina tem busca por serviço, e a distribuição é escolhida na geração da escala.

- Serviços, Rotinas e Tarefas têm cartões próprios. A escala semanal gera ocorrências após confirmação, com estratégias de responsabilidade e opção de tarefa avulsa.

- Os cartões passam a se chamar Tarefas e Rotinas, na ordem de cadastro.

- A página inicial de Tarefas mostra apenas Serviços e Tarefas. Os formulários usam o seletor compartilhado.

- Serviços por ambiente com peso e rotinas com frequência, início e horário.

## Meu perfil

- Informações pessoais, Minha rotina, Alimentação, tema e encerramento da sessão ficam na mesma tela.
- O atalho dessa tela no Início usa o nome Perfil.

## Nossa casa

- Nossa casa exibe Informações gerais, Moradores e Ambientes. Configurações fica acessível pelo Perfil.

- Salvar Informações gerais retorna ao cartão da casa.

- Os cartões de ambientes têm o lápis no topo e os avatares empilhados na linha inferior. A edição abre direto na lista e reúne a exclusão com confirmação.

- Cadastro de ambientes compartilhado, com tipos simplificados, opção de suíte e seleção dos responsáveis em quatro colunas.

- A seleção de moradores do núcleo usa cartões com avatar e destaque para os selecionados.

- Núcleos podem ser excluídos com confirmação. Moradores retornam à seção Sem núcleo.
- A lista de moradores e os núcleos usam a foto local da conta quando ela ainda não foi publicada no diretório.

- Máscaras de celular e CEP na digitação e nas telas de consulta.

- O resumo mostra o CEP e o endereço cadastrados abaixo do nome da casa.

- Cartões horizontais, resumo com avatares sobrepostos em uma linha e formulário direto de informações gerais. A lista com nomes abre ao clicar nos avatares.
- Moradores pré-cadastrados com convite de seis dígitos, edição de celular e redefinição de senha pelo administrador.
- Núcleos editáveis agrupam os moradores na lista. Perfil e Nossa casa usam o menu para voltar às demais telas.

## Navegação e aparência

- Cabeçalho com o título da página, botão Voltar no conteúdo, menu inferior flutuante e transições curtas com suporte a movimento reduzido.
- Títulos de atalhos maiores e cores por atalho no início.

## Perfil e rotinas

- Atalhos do perfil em linhas, avatar centralizado e correção na validação do endereço da foto.
- Ações de formulário alinhadas à direita, cartão de rotina com dias e horário separados e validação de horários em português.

## Interface simplificada

- Início com três atalhos quadrados e listas separadas de tarefas individuais e da casa.
- Casa Maceio disponível ao entrar. Perfil reduzido a informações pessoais, rotina e alimentação.
- Rotinas em cartões com visualização e edição em diálogo. Botão Voltar acima dos títulos internos.

## Primeiro acesso em etapas

- Conferência de celular pré-cadastrado, código de convite e saudação personalizada.
- Campos de senha e confirmação com seis indicadores animados.

## Acesso privado

- Login pelo celular e senha de seis dígitos com Firebase Authentication.
- Primeiro acesso por convite, liberação por UID no Firestore e guarda das rotas internas.

## Pessoas, casa e convivência

- Onboarding progressivo a partir do estado vazio e dados fictícios sob demanda.
- Perfil individual, rotina semanal, disponibilidade, habilidades, preferências, alimentação e privacidade.
- Configuração da casa, moradores, núcleos, ambientes vinculados, ocupações e histórico de solicitações.
- Recursos com propriedade e compartilhamento independentes e combinados contextualizados.

## Preparação do Firebase

- Inicialização opcional do SDK modular, configuração validada e pontos de acesso a Authentication e Firestore.
- Configuração local do CLI com regras iniciais que bloqueiam acesso do cliente ao Firestore.

## Fundação

- Migração do template para TypeScript estrito e arquitetura por funcionalidade.
- Design System com dois temas, layouts responsivos, navegação e dashboard.
- Sessão mock, dados da casa de demonstração, repositórios substituíveis e persistência local de tarefas e compras.
- Rotas dos módulos, manifesto, testes de comportamento e documentação técnica.
