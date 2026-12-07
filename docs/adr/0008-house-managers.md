# 0008 — Gestores da casa

Gestor é o nome do perfil administrativo na interface. A API verifica `accountAccess/{uid}.role` em conjunto com a sessão ativa. O diretório espelha o perfil no registro do morador. A troca do perfil atualiza os dois documentos em uma transação e exige outro gestor ativo. Convites pendentes podem receber o perfil e passam a usá-lo após a ativação.

O perfil Gestor autoriza a criação e edição de contas, a marcação de pagamentos e a configuração de serviços e rotinas, incluindo tarefas únicas. Moradores ativos continuam podendo acessar e executar as tarefas pelas regras de atribuição existentes.
