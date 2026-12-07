# ADR 0003 — Pessoas, casa e ambientes antes das responsabilidades

**Status** Aceito

O dashboard parte de um perfil local e uma casa opcional. A sequência recomendada é **Pessoas → Casa → Ambientes → Convivência → Responsabilidades**. O progresso é derivado. Exemplos exigem ação explícita.

O perfil mantém dados pessoais incorporados. Ambientes, núcleos, solicitações, ocupações, recursos e combinados mantêm identidade e referência à casa. Catálogos estáticos usam IDs estáveis. O estado local é gravado de uma vez para publicar aprovação e atribuição juntas. A substituição por Firestore requer comandos explícitos, transações, autorização e testes de acesso entre casas.

Acesso, ocupação, reserva e manutenção têm políticas distintas. A herança precisa ser configurada. O histórico da solicitação fica separado da ocupação efetiva. A propriedade dos recursos permanece identificada durante o compartilhamento. Veja [modelo de dados](../DATA_MODEL.md).
