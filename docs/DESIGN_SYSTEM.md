# Design System

Em Informações pessoais, o nome é editado no formulário da página. O lápis sobre a foto abre o diálogo de troca da imagem e mostra quando ela está disponível.

Os tokens semânticos estão em `src/styles/index.css` e são expostos ao Tailwind v4 via `@theme inline`. Use os tokens de fundo, texto, superfície, primária, secundária, destaque, borda e foco. Também há tokens para sucesso, atenção, erro, informação e futuras séries gráficas. O tema inicia claro e a preferência escura pode ser selecionada em Configurações.

| Módulo      | Cor de identificação |
| ----------- | -------------------- |
| Rotinas     | Verde                |
| Finanças    | Azul                 |
| Compras     | Amarelo              |
| Calendário  | Lilás                |
| Comunidade  | Coral                |
| Alimentação | Laranja suave        |
| Manutenção  | Neutro               |

Use as cores de identificação por meio de `data-tone`, em ícones, avatares e badges. Mantenha a superfície neutra e use texto para estados importantes.

A fonte Plus Jakarta Sans Variable é local. O título da página usa tamanho fluido, peso 800 e espaçamento compacto. A seção usa `.section-title` e os títulos dos itens usam `.card-title`. Corpo, labels, legendas e metadados usam uma escala menor com contraste independente da cor de módulo.

O espaçamento usa múltiplos de 4 como base. Cards têm raio de 20px. A navegação inferior e os diálogos respeitam as áreas seguras. Use áreas interativas de 44px, foco visível e Lucide em 16, 20, 24 ou 32px conforme o contexto. Respeite a preferência de movimento reduzido.

Use `Button` com variantes primária, contorno e discreta. Use `Dialog` para formulários breves. A apresentação é inferior no celular e centralizada em telas maiores. Use `Progress` com nome acessível e os estados compartilhados para carregamento, erro e listas vazias.

O formulário de configuração usa `SetupEditor` sobre o diálogo compartilhado, com estado de envio, mensagens de validação, aviso de descarte e seleção múltipla com labels. Cards e badges descrevem as políticas e estados em texto.

O início usa cartões de atalho quadrados em três colunas. O perfil usa cartões horizontais de largura total, com ícone, título e seta. Ações de formulário ficam à direita, com Cancelar antes da ação primária. O campo de foto aceita um endereço direto por HTTP ou HTTPS e mostra a foto centralizada. O cabeçalho fixo apresenta o título da rota. Quando aplicável, Voltar fica logo abaixo do cabeçalho, no início do conteúdo. A identificação da casa fica na gestão e na navegação lateral. A rotina usa uma linha de sete dias selecionáveis e dois horários.

Em telas menores, o menu inferior flutuante destaca a rota ativa. Trocas de página usam deslocamento curto e mudança de opacidade. O indicador ativo se move entre ícones. Respeite o movimento reduzido para as duas transições. As referências são [as barras de navegação do Material 3](https://m3.material.io/components/app-bars/) e [as barras de ferramentas das diretrizes da Apple](https://developer.apple.com/design/human-interface-guidelines/toolbars).

O resumo de Nossa casa mostra os avatares sobrepostos em uma linha. O conjunto é um único botão com foco visível que abre a lista de moradores, com avatar e nome por linha.

Na edição de núcleos, a seleção múltipla usa cartões com avatar, nome, foco visível e indicador de seleção.

Configurações usa cartões horizontais de mesma largura. A escolha de tema fica em um cartão com Claro e Escuro. Encerrar sessão usa os tokens coral claro e escuro.

Em Ambientes, o ícone e o nome ficam no topo do cartão, com o lápis à direita. Os avatares sobrepostos ocupam a linha inferior. A lixeira fica no rodapé da edição e abre uma confirmação.

Celular e CEP usam a mesma formatação ao editar e ao exibir valores, nos padrões `(00) 00000-0000` e `00000-000`. Os campos aceitam valores colados e oferecem teclado numérico.

As listas de seleção usam o componente Select, com superfície opaca, contorno e indicador da opção selecionada. A lista abre junto ao campo e oferece navegação por teclado.

Cada diálogo tem sua própria camada de fundo. Em diálogos sobrepostos, o fundo do atual escurece o anterior. A etapa de um formulário aparece logo abaixo do título. Use controle segmentado para escolher entre Única e Recorrente.

Tarefas usa uma agenda agrupada por data, com cabeçalhos compactos em tom secundário. Atrasadas aparecem antes dos próximos sete dias, e o histórico fica recolhido. Cada tarefa ocupa uma linha que abre os detalhes. As ações de assumir e concluir ficam no diálogo.

Listas vazias na agenda, nos catálogos de Serviços e Rotinas, nos resumos de tarefas do Início e em Finanças usam o componente EmptyState. O ícone e o título ficam centralizados. A descrição aparece quando há uma orientação útil.

Minhas tarefas e Tarefas da casa usam cartões compactos no Início. As linhas de tarefa mantêm 44px de área de toque e o estado vazio usa ícone e espaçamento menores.

Finanças usa duas abas segmentadas e um mês de referência compartilhado. Na Visão geral, Nova conta abre um diálogo com os cartões de seleção de responsáveis e a prévia da divisão. A lista de contas usa linhas compactas com nome, frequência, vencimento e valor. Cada linha abre um diálogo com as cotas, o estado de pagamento do mês e a ação de edição. Meu controle destaca o total do mês em um resumo azul acima da lista Minhas contas.

O campo de vencimento muda com a frequência e usa a seleção compartilhada para o dia da semana.

Compras usa abas segmentadas para Lista, Mercado e Despensa. Os filtros por categoria rolam na horizontal e, em Todos, o nome da categoria aparece acima de cada grupo com a mesma tipografia das datas da agenda. A pesquisa de produto aparece em diálogo e reúne catálogo e despensa. O carrinho usa campos compactos de quantidade e preço, com o total destacado no rodapé acima da navegação.

O campo de preço do carrinho usa máscara de centavos. Ao digitar 299, o campo exibe 2,99.

Ao fechar a busca depois de adicionar um produto, o foco vai para a linha da Lista ou para o preço no Mercado. Se o filtro ativo ocultaria o produto, a aba muda para a categoria dele.

O carrinho usa linhas compactas com quantidade × produto e preço editável. Toque no produto para alternar para os controles de quantidade, subtotal e remoção.

A seta fica no canto esquerdo e mantém o mesmo tamanho e fundo nos dois modos. Tocar fora da linha a recolhe. As informações deslizam na troca de modo quando o sistema permite animações.

Nos detalhes da conta, a linha da cota é a área de toque do checkbox. O cifrão fica à esquerda, o valor à direita e a linha paga tem fundo verde.

A Visão geral mostra o total mensal da casa em um cartão separado da lista. Em Meu controle, cada linha reserva espaço para o valor e o status da cota à direita.

Na prévia da divisão, cada participante tem um campo monetário com a cota e pode voltar ao cálculo automático.
