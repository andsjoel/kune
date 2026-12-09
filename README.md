# Kune

**A vida é melhor juntos.**

Kune significa “juntos” em esperanto. O aplicativo ajuda famílias e amigos que compartilham uma casa a organizar tarefas, despesas, compras e a convivência.

Para publicar na Vercel, configure as variáveis de produção conforme [Acesso ao Firebase](docs/FIREBASE_ACCESS.md).

Em **Meu perfil → Informações pessoais**, edite o nome na página e toque no lápis sobre a foto para trocar a imagem. A foto pode ser trocada a cada sete dias.

Em Compras, Lista, Mercado e Despensa têm filtros por categoria. Mercado sincroniza o carrinho e calcula o total. A Despensa permite sinalizar itens para reposição e consultar o histórico. A busca usa o catálogo interno em português. No preço do carrinho, digite 299 para informar R$ 2,99.

Ao adicionar um item pela busca, Compras rola até ele. No Mercado, o preço recebe o foco.

No carrinho, toque no produto para ajustar a quantidade, consultar o subtotal ou retirar o item. Toque fora para recolher os ajustes.

## Ambiente local

Use Node.js 22.22.2+ na linha 22, 24.15.0+ na linha 24 ou 26+. O projeto usa npm e versiona o lockfile.

```sh
npm ci
npm run dev
```

Abra o endereço indicado pelo Vite. Entre com celular com DDD e senha de seis dígitos. No PowerShell com execução de scripts bloqueada, use `npm.cmd`.

### Firebase

O app usa a configuração pública do SDK web via `.env.local`. Para configurar outro checkout, copie `.env.example` para `.env.local`, preencha os campos com os valores do app web do projeto Firebase e reinicie o Vite.

Authentication verifica as credenciais. Informações gerais da casa, moradores e núcleos são compartilhados pelo Firestore. Configure também `KUNE_FIREBASE_PROJECT` e credenciais do servidor para que o Vite possa executar a API de moradores. Veja [como ativar o Firebase e criar a primeira conta](docs/FIREBASE_ACCESS.md).

### Scripts

| Script                    | Finalidade                                |
| ------------------------- | ----------------------------------------- |
| `dev`                     | Iniciar o Vite                            |
| `build`                   | Verificar tipos e gerar `dist/`           |
| `preview`                 | Servir o build localmente                 |
| `lint` / `lint:fix`       | Verificar ou corrigir problemas de lint   |
| `format` / `format:check` | Formatar ou verificar a formatação        |
| `typecheck`               | Verificar TypeScript sem emitir arquivos  |
| `test` / `test:watch`     | Executar a suíte uma vez ou em observação |

## Estrutura

- `src/app` compõe providers e rotas. `src/layouts` abriga as estruturas de navegação.
- `src/features` organiza páginas, componentes, hooks e contratos por funcionalidade.
- `src/components`, `src/styles`, `src/lib` e `src/config` concentram padrões compartilhados.
- `src/types`, `src/mocks` e `src/services` representam domínio, dados fictícios e composição de repositórios.
- `src/stores` contém preferências da interface. `src/test` contém a configuração e os testes de integração.
- `public` contém o favicon e o manifesto. `docs` registra as decisões técnicas e de produto.

## Estado atual

A fase de fundação oferece dashboard, rotas iniciais e interações locais para adicionar e concluir tarefas e para adicionar e marcar compras. Finanças, eventos e mural exibem dados de exemplo. A sessão é demonstrativa. O manifesto prepara os metadados da futura PWA. Uma hospedagem futura precisará encaminhar rotas da SPA para `index.html`.

A próxima fase cobre autenticação, cadastro de casas, vínculos e permissões. Consulte o [roadmap](docs/ROADMAP.md), a [arquitetura](docs/ARCHITECTURE.md) e o [guia para agentes](AGENTS.md).

## Configuração de pessoas e casa

O aplicativo abre na casa Maceio. O início reúne atalhos para Perfil, Casa e Tarefas, com listas separadas de pendências individuais e da casa.

Em Nossa casa, o administrador pode cadastrar moradores, emitir convites de seis dígitos, redefinir senhas e organizar núcleos. Nome e foto do morador aparecem na lista compartilhada. As rotinas, as tarefas e os demais módulos da casa ainda usam os dados deste navegador. Consulte as [rotas](docs/ROUTES.md) e o [modelo de dados](docs/DATA_MODEL.md).

O cartão da casa mostra o nome, seguido do CEP e do endereço quando preenchidos. Clique na linha de avatares para abrir a lista com os nomes dos moradores.

Salvar em Informações gerais retorna ao cartão da casa com os dados atualizados.

Nossa casa reúne Informações gerais, Moradores e Ambientes. Meu perfil reúne informações pessoais, rotinas, alimentação, tema e encerramento da sessão.

Em Tarefas, Serviços cadastra atividades reutilizáveis com nome e peso. Rotinas concentra a criação de atividades únicas e recorrentes. A lista principal reúne Minhas, Todas e o filtro por morador.

Ao consultar Tarefas, o Kune materializa as ocorrências programadas para os próximos sete dias.

A agenda agrupa os próximos sete dias, destaca atrasadas e recolhe o histórico. Toque em uma tarefa para consultar os detalhes, assumir ou concluir quando disponível.

O Início mostra as pendências apenas da primeira data com tarefas a partir de hoje, nos cartões Minhas tarefas e Tarefas da casa.

Listas vazias de tarefas, serviços e rotinas usam o mesmo estado centralizado de Finanças.

Na Visão geral de Finanças, toque em uma conta para consultar as cotas e acessar a edição.

Em Meu controle, o total do mês selecionado aparece acima da lista Minhas contas, com status por cobrança. A Visão geral exibe o total mensal da casa e permite que gestores registrem pagamentos por cota e mês.

Ao editar uma cota em Finanças, o saldo da conta é redistribuído entre as cotas automáticas.

Em Finanças, a Visão geral lista as contas da casa e permite que gestores as cadastrem e editem. Cada conta configura nome, valor, frequência, vencimento opcional conforme a frequência e divisão por moradores ou por núcleos. As cotas automáticas são arredondadas para cima ao centavo. Meu controle mostra as cotas individuais e as cotas compartilhadas dos núcleos de que o morador participa. Gestores também criam tarefas e podem conceder ou remover o perfil de outro morador.

Em Definir núcleos, clique nos cartões com avatar para escolher os moradores. A lixeira exclui o grupo após confirmação e os moradores voltam para Sem núcleo.

Celulares e CEPs são formatados durante a digitação e na consulta. Os campos também aceitam números colados sem formatação.

Em Ambientes, escolha o tipo, o acesso e os responsáveis. Ambientes coletivos começam com todos selecionados e ambientes privativos começam sem seleção. Os cartões mostram os avatares dos responsáveis na linha inferior. Abra a edição pelo cartão para alterar ou excluir o ambiente.
