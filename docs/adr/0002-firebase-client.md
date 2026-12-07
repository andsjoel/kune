# ADR 0002 — Cliente Firebase

**Status** Aceito

O Kune inicializa um app nomeado pelo SDK modular quando recebe uma configuração web completa. As variáveis do Vite são validadas com Zod na partida. Com os campos vazios, o aplicativo segue em demonstração.

Os pontos de acesso de Authentication e Firestore ficam na infraestrutura e podem ser importados separadamente por futuros adaptadores. A sessão e os repositórios demonstrativos seguem locais até que o fluxo de contas e o isolamento entre casas estejam prontos.

A configuração do CLI aponta para regras iniciais de Firestore que bloqueiam operações de clientes. Essas regras são locais até uma publicação explícita. O projeto de destino deve ser escolhido no comando de implantação.
