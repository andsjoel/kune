import { options } from '@/components/common/SetupEditor'

export const days = options({
  mon: 'Segunda',
  tue: 'Terça',
  wed: 'Quarta',
  thu: 'Quinta',
  fri: 'Sexta',
  sat: 'Sábado',
  sun: 'Domingo',
})
export const modes = options({
  remote: 'Trabalho remoto',
  onsite: 'Trabalho presencial',
  hybrid: 'Trabalho híbrido',
  student: 'Estudante',
  retired: 'Aposentado',
  variable: 'Rotina variável',
  other: 'Outra',
  unknown: 'Não informado',
})
export const visibilities = options({
  private: 'Apenas eu',
  admins: 'Administradores autorizados',
  house: 'Moradores da casa',
})
export const preferences = options({
  unknown: 'Ainda não informado',
  like: 'Gosto de fazer',
  neutral: 'Sem preferência',
  avoid: 'Prefiro evitar',
  cannot: 'Não posso realizar',
})
export const skills = options({
  unknown: 'Ainda não informado',
  none: 'Não sei realizar',
  basic: 'Conhecimento básico',
  capable: 'Sei realizar',
  experienced: 'Tenho experiência',
})
export const activities = [
  {
    id: 'cleaning',
    label: 'Limpeza e organização',
    items: options({
      sweep: 'Varrer',
      mop: 'Passar pano',
      bathrooms: 'Limpar banheiros',
      dishes: 'Lavar louça',
      cleanKitchen: 'Limpar cozinha',
      organize: 'Organizar ambientes',
      furniture: 'Limpar móveis',
      windows: 'Limpar vidros',
      trash: 'Retirar lixo',
      pantry: 'Organizar despensa',
      appliances: 'Higienizar eletrodomésticos',
    }),
  },
  {
    id: 'food',
    label: 'Alimentação',
    items: options({
      cook: 'Cozinhar',
      groupMeals: 'Preparar refeições coletivas',
      menu: 'Planejar cardápios',
      sides: 'Preparar acompanhamentos',
      meals: 'Organizar refeições',
      groceries: 'Fazer compras de supermercado',
      foodStorage: 'Organizar alimentos',
    }),
  },
  {
    id: 'maintenance',
    label: 'Manutenção',
    items: options({
      repairs: 'Pequenos reparos',
      assembly: 'Montagem de móveis',
      plants: 'Cuidados com plantas',
      garden: 'Jardinagem',
      outdoors: 'Limpeza de áreas externas',
      pool: 'Cuidados com piscina',
      tools: 'Organização de ferramentas',
      tech: 'Suporte tecnológico',
    }),
  },
  {
    id: 'admin',
    label: 'Administração',
    items: options({
      finances: 'Organizar finanças',
      payments: 'Controlar pagamentos',
      purchases: 'Planejar compras',
      prices: 'Pesquisar preços',
      services: 'Agendar serviços',
      events: 'Organizar atividades coletivas',
      needs: 'Verificar necessidades da casa',
    }),
  },
]
