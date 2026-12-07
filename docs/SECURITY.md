# Segurança e ambiente

As rotas internas exigem sessão do Firebase Authentication e liberação ativa no Firestore. Os módulos internos ainda usam armazenamento local.

Antes de disponibilizar dados reais, integre Firebase Authentication, derive a identidade de uma sessão verificada, valide vínculos e permissões no servidor ou nas regras do Firestore e teste acesso entre casas. Valide também os limites das entradas, integridade dos valores e proteção contra abuso. Teste permissões e negativas com o Emulator Suite antes da publicação.

A configuração web do Firebase é validada com Zod na inicialização. Variáveis `VITE_` vão para o bundle. Mantenha credenciais administrativas e tokens no ambiente servidor.

O Firestore permite consultar a existência de um pré-cadastro válido pelo celular para exibir a etapa de convite. Esse documento contém somente o vencimento. Nome e código ficam separados. O consumo do pré-cadastro e do convite é atômico com a liberação da conta.

O manifesto estático prepara os metadados da PWA. Defina uma estratégia explícita para cache, atualização e limpeza de sessão antes de adicionar service worker. Mantenha conteúdo privado fora do cache até definir isolamento e expiração. Push exigirá consentimento e gestão do ciclo de vida dos tokens.

A configuração local é demonstrativa. O navegador guarda os dados sem isolamento entre pessoas com acesso ao mesmo perfil do navegador. Visibilidade, papéis e convites exercitam a modelagem. A entrada remota e a confidencialidade dependem da infraestrutura real. Use dados fictícios, inclusive nos campos opcionais de saúde.
