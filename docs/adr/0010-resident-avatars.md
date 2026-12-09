# 0010 — Fotos dos moradores

O navegador recorta e converte a foto em JPEG. A API aceita até 256 KB, reserva o envio em uma transação e aplica o intervalo de sete dias com o relógio do servidor. A foto antiga permanece em uso até a confirmação da nova. As gravações e leituras do bucket são exclusivas da API e o Firestore guarda a referência atual do arquivo.

Moradores ativos podem ler as fotos atuais da casa. O cliente busca a imagem com autenticação e mantém uma cópia em memória por sessão e versão. Avatares antigos cadastrados como URL permanecem legíveis.
