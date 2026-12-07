import {
  ArrowUpRight,
  CalendarPlus,
  ListPlus,
  Megaphone,
  Plus,
  ShoppingBasket,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { AddTask } from '@/features/routines/AddTask'
import { AddShoppingItem } from '@/features/shopping/AddShoppingItem'
import { NAVIGATION } from '@/config/navigation'

const previews = [
  { label: 'Registrar despesa', module: NAVIGATION.finances, icon: Wallet },
  { label: 'Criar evento', module: NAVIGATION.calendar, icon: CalendarPlus },
  { label: 'Publicar aviso', module: NAVIGATION.community, icon: Megaphone },
  { label: 'Reportar problema', module: NAVIGATION.maintenance, icon: Wrench },
]

function ActionLabel({
  icon: Icon,
  label,
  tone,
  preview,
}: {
  icon: LucideIcon
  label: string
  tone: string
  preview?: boolean
}) {
  return (
    <>
      <span className="module-icon" data-tone={tone}>
        <Icon size={19} />
      </span>
      <span className="quick-copy">
        <strong>{label}</strong>
        {preview && <small>Em breve · Abrir módulo</small>}
      </span>
      {preview ? (
        <ArrowUpRight className="quick-end" size={15} />
      ) : (
        <Plus className="quick-end" size={17} />
      )}
    </>
  )
}

export function QuickActions({ now }: { now: Date }) {
  return (
    <div className="quick-grid">
      <AddTask
        now={now}
        trigger={
          <button className="quick-action" type="button">
            <ActionLabel
              icon={ListPlus}
              label="Adicionar tarefa"
              tone="green"
            />
          </button>
        }
      />
      <AddShoppingItem
        trigger={
          <button className="quick-action" type="button">
            <ActionLabel
              icon={ShoppingBasket}
              label="Adicionar item de compra"
              tone="yellow"
            />
          </button>
        }
      />
      {previews.map(({ label, module, icon }) => (
        <Link className="quick-action" key={module.path} to={module.path}>
          <ActionLabel icon={icon} label={label} tone={module.tone} preview />
        </Link>
      ))}
    </div>
  )
}
