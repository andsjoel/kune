# Padrões de código

Use nomes técnicos em inglês e textos de interface em pt-BR. Prefira exports nomeados, componentes e tipos em PascalCase, funções em camelCase e constantes estáticas em UPPER_SNAKE_CASE quando apropriado. Nomeie arquivos de componente pelo componente e arquivos de serviços, schemas e utilitários em kebab-case.

Use TypeScript estrito e tipagem explícita nas fronteiras. Separe regras de domínio do JSX. Consuma dados consultados com TanStack Query e faça invalidação após gravar. Use Zod para validar entradas e configure categorias e navegação em `src/config`.

Comece procurando primitivas e padrões existentes. Crie novas abstrações quando houver um uso concreto. Teste com funções puras para utilitários e com ações de usuário para fluxos da interface.

Execute lint, checagem de tipos, testes e build. Use Prettier para normalizar a formatação.
