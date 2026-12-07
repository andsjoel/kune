# 0005 — Gestão compartilhada da casa

## Decisão

A API de moradores roda no mesmo endereço do app no Vite local. Ela valida o token Firebase e exige um vínculo ativo para ler a casa. Escritas administrativas exigem `role: admin` em `accountAccess/{uid}`. Cada morador pode atualizar seu nome e sua foto.

Os documentos de `houseMembers`, `houseMemberPhones`, `houseGroups` e `houses/maceio` ficam privados pelas regras do Firestore. A API devolve celular e código somente ao administrador. O UID do Firebase Authentication coincide com o ID do morador para preservar o vínculo quando o celular muda.

O servidor valida o código de seis dígitos com prazo de validade e limite de tentativas por morador. A ativação associa a senha criada ao usuário do Firebase Auth e consome o convite. A redefinição gera outro convite e desativa a autenticação até a nova senha.

## Consequências

O diretório, os núcleos, as informações gerais e os novos ambientes são compartilhados. Ambientes usam a subcoleção `houses/maceio/areas`, com inclusão explícita dos responsáveis privativos e exclusões explícitas dos coletivos. Vínculos de ambientes legados, ocupações, recursos, combinados e rotinas ainda usam a persistência local. A versão hospedada precisa servir a API na mesma origem e usar credenciais próprias do servidor.
