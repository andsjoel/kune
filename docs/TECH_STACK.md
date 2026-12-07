# Stack técnica

| Biblioteca                                     | Uso na fundação                                                                        |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| React, React DOM, Vite e TypeScript            | SPA, desenvolvimento, build e tipos estritos                                           |
| Tailwind CSS v4 e plugin Vite                  | Utilitários e integração dos tokens semânticos                                         |
| Shadcn/ui e Radix UI                           | Modelo de componentes locais com primitivas de diálogo, avatar, progresso e composição |
| Lucide React                                   | Ícones funcionais                                                                      |
| CVA, clsx e tailwind-merge                     | Variantes, composição e resolução de classes                                           |
| Plus Jakarta Sans Variable                     | Fonte local                                                                            |
| Sonner e Motion                                | Feedback das mutações e microinterações com movimento reduzido                         |
| React Router                                   | Rotas, layouts e tratamento de erros de navegação                                      |
| TanStack Query e Zustand                       | Dados consultados e preferências de interface, respectivamente                         |
| React Hook Form, Zod e resolvers               | Formulários e validação nas fronteiras de entrada                                      |
| date-fns                                       | Datas e horários em pt-BR                                                              |
| ESLint, typescript-eslint e plugin React Hooks | Análise de código e regras de hooks                                                    |
| Prettier                                       | Formatação                                                                             |
| Vitest, jsdom e Testing Library                | Testes DOM, interações e asserções acessíveis                                          |

O lockfile registra as versões resolvidas. O arquivo `components.json` aponta para o CSS e aliases do projeto. Os componentes Radix seguem o modelo de código local do Shadcn e usam os estilos do Kune.

O SDK modular do Firebase inicializa o projeto web e disponibiliza pontos de acesso para Authentication e Cloud Firestore. Login e repositórios remotos seguem planejados, assim como Cloud Messaging e vite-plugin-pwa. Recharts entra quando houver um indicador que precise de visualização gráfica. O manifesto é estático na fundação.

O `overrides` do npm exige uma versão corrigida de `@grpc/grpc-js` para a dependência transitiva do Firestore. Reavalie o override quando o SDK passar a exigir uma versão corrigida.

Referências oficiais [Tailwind com Vite](https://tailwindcss.com/docs/installation/using-vite), [Shadcn com Vite](https://ui.shadcn.com/docs/installation/vite), [React Router](https://reactrouter.com/start/data/installation), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/quick-start) e [Vitest](https://vitest.dev/guide/).
