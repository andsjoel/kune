# 0009 — Compras compartilhadas

Compras usa o catálogo local em português. O catálogo é carregado sob demanda e aceita busca por nome e sinônimo. Itens criados na lista passam a aparecer na despensa quando a compra é confirmada.

A sessão ativa acessa a área de compras da casa padrão pela API existente. O cliente consulta o Firestore por meio da API e recebe atualizações de uma assinatura de leitura da área de compras. A conexão é renovada regularmente com nova verificação de acesso. A consulta periódica cobre interrupções na assinatura. As regras do Firestore continuam reservando as gravações à API do servidor.

A lista, a compra ativa e a despensa são atualizadas em transações na área de compras da casa. Só pode haver uma compra ativa. Cada item da lista pode ser marcado como pego uma vez. Entradas extras no carrinho têm seu próprio preço e quantidade. Na confirmação, a transação atualiza a despensa, retira os itens comprados da lista e grava um recibo de histórico separado. Repetir a confirmação da mesma compra não duplica o recibo nem a entrada na despensa.

Preços são armazenados em centavos e quantidades em milésimos da unidade. O subtotal calcula o preço de cada linha e arredonda ao centavo. Preços ainda não informados permanecem identificados no recibo. O estado da despensa é atualizado pelos moradores e não deduz consumo automaticamente.
