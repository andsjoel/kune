# Trabalhando no Kune

Kune ajuda famílias e amigos a organizar uma casa compartilhada. O produto usa português brasileiro na interface e identificadores técnicos em inglês.

- Use texto direto na interface. Mantenha rótulos, instruções de uso, mensagens de erro e estados vazios necessários. Use **Voltar** com seta à esquerda no início do conteúdo de uma seção interna. O cabeçalho apresenta o título da página. Alinhe ações de formulário à direita, com a ação primária por último. Use mensagens de validação em português que indiquem o que corrigir.

- Antes de desenvolver uma funcionalidade, leia este arquivo e a documentação relacionada em `docs/`. Analise a implementação existente e preserve os comportamentos que a tarefa não altera.
- Mantenha páginas, hooks e contratos na feature correspondente. Componentes compartilhados devem ser independentes de features. Use caminhos relativos dentro da feature e `@/` entre áreas. Exponha pontos de entrada específicos para consumidores externos e evite ciclos e agregadores genéricos.
- Separe persistência, regras de domínio e interface. A interface consome hooks ou funções de leitura da feature. Use contratos de repositório para persistência e Zod em entradas externas.
- Use o [Design System](docs/DESIGN_SYSTEM.md) em todas as telas. Procure um componente existente antes de criar outro. Valide teclado, foco, temas, movimento reduzido e largura de celular.
- TanStack Query gerencia as consultas e mutações, com chaves que incluem a casa. Zustand guarda preferências compartilhadas da interface. Use estado local para o restante. Evite cópias paralelas dos dados consultados.
- Use TypeScript estrito, exports nomeados, PascalCase para componentes, camelCase para funções, `use` para hooks e kebab-case para utilitários, serviços e schemas. Use centavos inteiros para dinheiro.
- Introduza dependências somente quando houver uso comprovado. Use npm, atualize o lockfile e confira compatibilidade com os pré-requisitos.
- Preserve dados fictícios nesta fase. Identifique a sessão mock. Trate `VITE_*` como público e mantenha credenciais fora do repositório. A autorização real deve ser aplicada pela infraestrutura e testada entre casas.
- Teste fluxos pelo comportamento visível. Execute `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e `npm run format:check` após alterações e reporte resultados reais.
- Atualize README, documentação afetada e changelog quando comportamentos ou decisões mudarem. Registre decisões arquiteturais em `docs/adr/`.

- Evolua na ordem Pessoas → Casa → Ambientes → Convivência → Responsabilidades. Use Maceio como casa padrão e mantenha os demais registros vazios por padrão. Separe preferências, restrições, disponibilidade e permissões.
