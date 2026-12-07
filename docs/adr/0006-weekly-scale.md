# 0006 — Escala semanal

Serviços e rotinas preservam seus identificadores. A API valida a estratégia da rotina e resolve a elegibilidade pelo ambiente ao gerar uma semana. A prévia tem uma assinatura dos resultados. A confirmação verifica a assinatura e grava a escala uma vez por semana.

As datas civis usam o fuso da casa. A geração trata as datas como dias inteiros e preserva os horários locais. Os bloqueios de disponibilidade são enviados voluntariamente sem título ou descrição da rotina pessoal.

Cada documento em `houses/maceio/weeks` guarda a escala confirmada e as tarefas avulsas da semana. Confirmação, criação de tarefa avulsa e ações do responsável atualizam o documento em transação.
