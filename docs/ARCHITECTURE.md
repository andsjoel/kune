# Arquitetura

A SPA compõe React Router, Firebase Authentication, TanStack Query, tema, Motion e Sonner. O layout público apresenta login e primeiro acesso. O layout interno exige liberação no Firestore e mantém o contexto dos módulos locais. Veja [ADR 0004](adr/0004-private-account-access.md).

`features` agrupa páginas, UI específica, hooks e contratos. `components` contém primitivas e padrões compartilhados. Use `config` para metadados de navegação e categorias, `lib` para formatação e composição de classes, e `types` para entidades compartilhadas.

Para tarefas e compras, o fluxo é **página → hook → contrato de repositório → implementação mock**. `services/repositories.ts` seleciona a implementação. As consultas são identificadas por casa e feature. Tarefas incluem a data local. Mutações validam as entradas do formulário, gravam no repositório e invalidam a chave correspondente. A conclusão atualiza o indicador do dashboard a partir da lista consultada.

Fixtures de leitura simples ficam em `mocks/fixtures.ts`. À medida que ganharem persistência, exponha seus dados por hooks e contratos da feature. As preferências globais de tema e sidebar vivem em Zustand.

O armazenamento local serve ao cenário de um navegador, com tarefas por dia e compras por casa. A versão da chave permite invalidar formatos antigos. Trocar de casa, sincronizar abas ou dispositivos e autorização real exigem trabalho futuro.

A infraestrutura em `src/services/firebase` centraliza o cliente Firebase e os pontos de acesso a Authentication e Firestore. A sessão mock e os repositórios locais permanecem ativos. Veja [rotas](ROUTES.md), [segurança](SECURITY.md), [ADR 0001](adr/0001-initial-architecture.md) e [ADR 0002](adr/0002-firebase-client.md).

A configuração usa `useSetup`, `SetupRepository` e regras do domínio. Cada mutação lê o snapshot atual, aplica o comando, valida com Zod e grava uma versão consistente. Web Locks coordena gravações entre abas quando disponível. TanStack Query reflete a gravação. A aprovação revalida política, ocupantes e datas e persiste decisão e ocupação juntas. Veja [ADR 0003](adr/0003-people-house-and-spaces-first.md).
