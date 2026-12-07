# 0007 — Contas da casa

As contas são armazenadas em `houses/{houseId}/bills`. A API de moradores usa a sessão ativa para leitura e o perfil Gestor para cadastro, edição e marcação de pagamento. As referências a moradores e núcleos são validadas em uma transação na gravação.

Cada parte persiste o identificador do morador ou núcleo participante e, quando a cota é editada, o valor fixo em centavos. A cota do núcleo aparece como compartilhada no Meu controle de todos os seus integrantes atuais. Registros anteriores com responsável individual por núcleo são lidos pelo identificador do núcleo.

O valor é armazenado em centavos inteiros. O restante após as cotas fixas é dividido igualmente entre as cotas automáticas e arredondado para cima ao centavo. O arredondamento pode fazer a soma exceder o valor da conta. Cotas fixas precisam caber no total e cobri-lo quando não houver cotas automáticas. O vencimento é opcional. Contas semanais guardam o dia da semana. Contas mensais guardam o dia do mês, com o último dia como referência nos meses mais curtos. Contas anuais guardam dia e mês. Contas únicas e quinzenais guardam a data completa do primeiro pagamento. Datas antigas com dia e mês continuam legíveis.

Meu controle projeta as cobranças do mês selecionado a partir da frequência. Uma conta mensal sem vencimento conta uma vez por mês. As demais frequências precisam de uma data ou de um dia da semana suficiente para projetar cobranças. O pagamento registra o valor mensal por cota na subcoleção `payments` da conta, separada por mês. Para contas recorrentes com várias cobranças no mês, a marcação confirma o conjunto dessas cobranças daquela cota. O estado Pago corresponde ao valor vigente da cota no mês.
