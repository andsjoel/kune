# Modelo de dados

`User` é a conta. `HouseholdMember` é o vínculo com uma `Household`. O vínculo contém papel, situação e núcleo opcional. Dependentes podem ter um vínculo sem conta. Um usuário poderá ter vínculos em diferentes casas.

Cada entidade compartilhada tem `householdId`. A casa contém núcleos familiares, moradores, ambientes, rotinas, tarefas, despesas, rateios, listas de compras, itens, eventos, avisos e solicitações de manutenção.

A responsabilidade de uma tarefa pode ser de um morador, de um núcleo, de um grupo ou da casa. `Routine` é a definição recorrente, com frequência diária, semanal ou mensal, alocação fixa ou rodízio e esforço opcional. `Task` é a ocorrência, com prazo, referência opcional à rotina e data de conclusão. Os contratos de indisponibilidade, troca e execução registram períodos, participantes e histórico. Os fluxos correspondentes e o cálculo do rodízio estão planejados.

A despesa guarda centavos inteiros e tipo de divisão. Há cinco tipos previstos, entre moradores, entre núcleos, por valor, por percentual e individual. `ExpenseShare` representa o valor calculado de um destinatário em centavos. Critérios de arredondamento e soma das parcelas serão definidos com o motor de rateio.

O código está em `src/types/domain.ts`. O mock usa “Nossa casa”, em Maceió, com quatro famílias, adultos, dependentes e espaços comuns.

## Casa padrão e configuração local

A casa Maceio tem identificador fixo. As informações gerais e os registros de moradores e núcleos são compartilhados no Firebase. Rotinas, tarefas e dados demonstrativos ficam em armazenamento local por conta.

- `houses/maceio` contém nome, CEP, endereço, bairro e data de início.
- `houses/maceio/areas` contém tipo, nome, acesso e responsáveis. Ambientes privativos guardam os responsáveis escolhidos. Ambientes coletivos guardam as exceções e incluem os demais moradores.
- `houses/maceio/services` guarda nome e peso. `houses/maceio/routines` guarda ambiente, serviço, nome, frequência, dias, início e horário. Rotinas antigas podem ler o ambiente legado do serviço até serem editadas.
- `houseMembers` guarda nome, avatar, celular e estado da conta. `houseMemberPhones` garante unicidade do celular. `houseGroups` guarda o nome do núcleo e os IDs dos membros. Excluir um núcleo remove apenas o documento do grupo e deixa os moradores sem núcleo. Consulte a [decisão sobre a API da casa](adr/0005-house-directory.md).

- `UserProfile` tem identidade independente do vínculo, com blocos semanais, disponibilidade, exceções, habilidades, alimentação e visibilidade. Uma hora final anterior à inicial estende o bloco ao dia seguinte. Bloqueios, preferências e restrições são independentes.
- `HouseholdSetup` reúne a residência e os registros relacionados. `HouseholdMember` distingue tipo e papel. Um núcleo associa integrantes pelo vínculo e pode ocupar vários ambientes.
- `HouseholdArea` mantém acesso, ocupação, reserva, manutenção e hierarquia. O pai pertence à casa e a herança é explícita. Um banheiro de suíte é uma entidade. Arquivar o pai exige desvincular ou arquivar filhos ativos.
- `AreaOccupancyRequest` guarda solicitante, decisão e datas. `AreaOccupancy` registra a atribuição. Datas de vigência são locais no fuso da casa. O histórico usa instantes ISO. Ocupações exclusivas sobrepostas são recusadas.
- `HouseholdResource` separa propriedade de compartilhamento. `HouseholdAgreement` pode ser geral ou associado a ambientes ou recursos.
- O onboarding deriva progresso dos registros e de etapas opcionais ignoradas. Veja o [conceito de rotinas](ROUTINES_CONCEPT.md).
