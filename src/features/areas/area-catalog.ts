import {
  Bath,
  BedDouble,
  Car,
  CookingPot,
  DoorOpen,
  Flower2,
  House,
  LampDesk,
  Sofa,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react'
import { options } from '@/components/common/SetupEditor'
import type { areaTypes } from './area-schema'

type Type = (typeof areaTypes)[number]
type Item = {
  label: string
  category: string
  icon: LucideIcon
  features?: Record<string, string>
}
const bedroom = {
  label: 'Quarto',
  category: 'Descanso',
  icon: BedDouble,
  features: {
    closet: 'Closet',
    ac: 'Ar-condicionado',
    fan: 'Ventilador',
    balcony: 'Varanda',
    independent: 'Acesso independente',
  },
}
const bathroom = {
  label: 'Banheiro',
  category: 'Higiene',
  icon: Bath,
  features: {
    shower: 'Chuveiro',
    toilet: 'Vaso sanitário',
    sink: 'Pia',
    screen: 'Box',
    ventilation: 'Ventilação natural',
  },
}
const living = { label: 'Sala de estar', category: 'Convívio', icon: Sofa }
const kitchen = {
  label: 'Cozinha',
  category: 'Serviço',
  icon: CookingPot,
  features: {
    counter: 'Bancada',
    storage: 'Armazenamento',
    meals: 'Área de refeições',
  },
}
const garage = {
  label: 'Garagem',
  category: 'Circulação',
  icon: Car,
  features: { cover: 'Cobertura', gate: 'Portão automatizado' },
}
const outdoor = { label: 'Área externa', category: 'Exterior', icon: Flower2 }
const household = {
  label: 'Ambiente personalizado',
  category: 'Outros',
  icon: House,
}
export const areaCatalog: Record<Type, Item> = {
  bedroom,
  bathroom,
  'powder-room': { ...bathroom, label: 'Lavabo' },
  living,
  dining: { ...living, label: 'Sala de jantar' },
  tv: { ...living, label: 'Sala de televisão' },
  kitchen,
  pantry: { ...kitchen, label: 'Despensa', features: undefined },
  laundry: { label: 'Lavanderia', category: 'Serviço', icon: WashingMachine },
  service: {
    label: 'Área de serviço',
    category: 'Serviço',
    icon: WashingMachine,
  },
  office: {
    label: 'Escritório',
    category: 'Trabalho',
    icon: LampDesk,
    features: {
      stations: 'Estações de trabalho',
      exclusive: 'Uso exclusivo temporário',
    },
  },
  garage,
  parking: { ...garage, label: 'Vaga de garagem' },
  porch: { ...outdoor, label: 'Varanda' },
  balcony: { ...outdoor, label: 'Sacada' },
  garden: { ...outdoor, label: 'Jardim' },
  yard: { ...outdoor, label: 'Quintal' },
  outdoors: outdoor,
  pool: {
    ...outdoor,
    label: 'Piscina',
    features: { cover: 'Cobertura', filter: 'Sistema de filtragem' },
  },
  gourmet: { ...kitchen, label: 'Área gourmet', category: 'Convívio' },
  barbecue: {
    ...kitchen,
    label: 'Churrasqueira',
    category: 'Convívio',
    features: undefined,
  },
  hall: { label: 'Corredor', category: 'Circulação', icon: DoorOpen },
  stairs: { label: 'Escada', category: 'Circulação', icon: DoorOpen },
  storage: { ...household, label: 'Depósito', category: 'Serviço' },
  closet: { ...bedroom, label: 'Closet', features: undefined },
  recreation: { ...living, label: 'Área de lazer' },
  guest: { ...bedroom, label: 'Quarto de hóspedes' },
  custom: household,
}
export const areaChoices = Object.entries(areaCatalog).map(([value, item]) => ({
  value,
  label: item.label,
}))
export const accessLabels = {
  private: 'Privativo',
  shared: 'Coletivo',
  restricted: 'Compartilhado restrito',
}
export const occupancyLabels = {
  none: 'Sem ocupação exclusiva',
  individual: 'Individual',
  family: 'Núcleo familiar',
  group: 'Grupo de moradores',
}
export const reservationLabels = {
  none: 'Sem reserva',
  automatic: 'Reserva automática (futura)',
  approval: 'Reserva mediante aprovação (futura)',
}
export const stateLabels = {
  undefined: 'Não definida',
  available: 'Disponível',
  unavailable: 'Indisponível',
}
export const accessChoices = options(accessLabels)
