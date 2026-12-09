# Configurar o acesso no Firebase

O upload de fotos usa o bucket padrão `kune-casa.firebasestorage.app`. Mantenha as regras de Storage em modo de produção. O arquivo `storage.rules` bloqueia acesso direto dos clientes. A conta de serviço da API deve poder criar, ler e excluir objetos no bucket. A API usa a sessão ativa e controla o intervalo de sete dias por morador.

## Produção na Vercel

Em **Settings → Environment Variables**, configure as seis variáveis `VITE_FIREBASE_*` de `.env.example` com a configuração web do projeto. Configure também `KUNE_FIREBASE_PROJECT=kune-casa` e `KUNE_FIREBASE_SERVICE_ACCOUNT_JSON` com o JSON da conta de serviço em uma variável sensível do servidor. A conta de serviço precisa acessar Authentication e Firestore. Faça um novo deployment após salvar as variáveis. O arquivo `vercel.json` configura as rotas do app e a função `/api/house-members`.

## Ativar o projeto

No projeto `kune-casa`, abra Authentication, clique em **Vamos começar** e ative **E-mail/senha**. Mantenha a política de senha compatível com seis dígitos. Em Firestore Database, crie o banco padrão em modo de produção se ele ainda não existir. Publique as regras do arquivo `firestore.rules` na aba **Regras**. Com a CLI autenticada, a alternativa é `firebase deploy --only firestore:rules --project kune-casa`.

## Liberar a primeira conta

1. Gere um código de convite de uso único.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(16).toString('hex'))"
   ```

2. No Firestore, crie `firstAccessRegistrations/{email}` usando como ID o celular com 11 dígitos mais `@kune.account`. O único campo é `expiresAt` como **timestamp** futuro.
3. Crie `firstAccessInvites/{código}` com `email` (string), `displayName` (nome que aparecerá na saudação) e `expiresAt` como **timestamp**. Use o mesmo vencimento do pré-cadastro.
4. Abra `/primeiro-acesso`. O celular pré-cadastrado libera o campo de convite. Depois que o código for confirmado, escolha e repita a senha de seis dígitos. O link `/primeiro-acesso?convite=CODIGO` preenche o código após a conferência do celular.
5. Após concluir, use o celular e a senha para entrar. A ativação consome os documentos de convite e pré-cadastro ao liberar a conta.

O exemplo de e-mail é `61999999999@kune.account`. Use o número real de quem receberá o convite. A senha é definida na tela. O link deve ser compartilhado apenas com a pessoa convidada.

### Liberação manual pelo console

Para criar uma conta diretamente em Authentication, adicione o usuário com o e-mail sintético e a senha de seis dígitos. Copie o UID gerado. No Firestore, crie `accountAccess/{uid}` com `active` booleano igual a `true` e `email` com o identificador sintético. O login pelo celular então usa essa mesma identidade.

Para revogar acesso, altere `active` para `false`. O endereço sintético funciona como identificador de login.

## Administração de moradores

A API local usa `KUNE_FIREBASE_PROJECT` e Application Default Credentials. Em um computador com a Firebase CLI autenticada, o Vite também aceita `KUNE_FIREBASE_CLI_LIB` apontando para a pasta `lib` do pacote `firebase-tools` e `KUNE_FIREBASE_CLI_ACCOUNT_INDEX` com o índice da conta (começando em zero). Configure essas variáveis em `.env.local` e mantenha as credenciais no servidor.

A conta administradora precisa de `role: admin` no seu documento `accountAccess/{uid}` ativo. Em **Nossa casa → Moradores**, adicione nome e celular. Abra a ficha do morador para copiar o código de seis dígitos. Compartilhe-o apenas com o destinatário. O código vence em sete dias e permite até cinco tentativas incorretas. A mesma ficha permite gerar um novo convite. Os convites anteriores de 32 caracteres continuam compatíveis com o primeiro acesso.

Ao redefinir uma senha, o servidor revoga as sessões e desativa a entrada com a senha provisória `123456`. O morador entra pelo fluxo **Primeiro acesso** com o novo código e cria a senha definitiva. Credenciais do servidor só são necessárias na máquina que roda a API. Uma hospedagem com arquivos estáticos deve encaminhar `/api/house-members` para um servidor que execute a API.
