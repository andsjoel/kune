# Rotas

| Caminho                                           | Tela                                                   |
| ------------------------------------------------- | ------------------------------------------------------ |
| /                                                 | Atalhos e listas de tarefas individuais e da casa      |
| /login                                            | Entrada por celular e senha                            |
| /primeiro-acesso                                  | Celular pré-cadastrado, convite e confirmação da senha |
| /profile                                          | Meu perfil com atalhos pessoais, tema e sessão         |
| /profile/:section                                 | Detalhe da seção do perfil                             |
| /house, /house/edit                               | Gestão e informações gerais de Maceio                  |
| /house/members, /house/members/:memberId          | Moradores e detalhe do vínculo                         |
| /house/families, /house/families/:familyId        | Núcleos e detalhe                                      |
| /house/areas, /house/areas/:areaId                | Busca, filtros e detalhe dos ambientes                 |
| /house/occupancy, /house/occupancy/requests       | Ocupações e solicitações                               |
| /house/resources, /house/resources/:resourceId    | Recursos e detalhe                                     |
| /house/agreements, /house/agreements/:agreementId | Combinados e detalhe                                   |
| /tasks                                            | Minhas, Todas e tarefas por morador                    |
| /tasks/services, /tasks/routines                  | Cadastros de serviços e rotinas                        |
| /routines, /routines/:catalog                     | Endereços anteriores redirecionam para Tarefas         |
| /settings                                         | Atalho para Meu perfil                                 |
| /onboarding                                       | Redireciona ao início                                  |
| /onboarding/profile, /onboarding/house            | Endereços anteriores de perfil e casa                  |
| /demo/dashboard                                   | Painel anterior para contas com dados de demonstração  |
| /shopping                                         | Lista, compra compartilhada, despensa e histórico      |
| /finances                                         | Contas da casa e controle mensal                       |
| /calendar, /community                             | Módulos com exemplos da demonstração anterior          |
| /meals, /maintenance, /notifications              | Estados iniciais                                       |

Sem uma conta liberada, as rotas internas redirecionam para o login. O perfil expõe `personal-info`, `schedule` e `food`. Informações pessoais abre o formulário diretamente. Minha rotina usa diálogos de visualização e edição. Alimentação aguarda implementação.

Meu perfil reúne atalhos pessoais, tema e encerramento da sessão. As subtelas de Meu perfil e Nossa casa exibem Voltar acima do conteúdo. A tela de Moradores dá acesso aos núcleos, que são criados e editados em diálogos.
